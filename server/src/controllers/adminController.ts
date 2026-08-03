import { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcryptjs';

export const getOverview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;

    const [
      totalUsers,
      farmers,
      buyers,
      admins,
      totalListings,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      totalCrops,
      totalLivestock,
      totalMessages,
      totalConversations,
      recentUsers,
      recentOrders,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'FARMER' } }),
      prisma.user.count({ where: { role: 'BUYER' } }),
      prisma.user.count({ where: { role: 'ADMIN' } }),
      prisma.listing.count(),
      prisma.order.count(),
      prisma.order.count({ where: { status: 'pending' } }),
      prisma.order.count({ where: { status: 'delivered' } }),
      prisma.crop.count(),
      prisma.livestock.count(),
      prisma.message.count(),
      prisma.conversation.count(),
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          user: { select: { id: true, name: true, email: true } },
          listing: { select: { id: true, name: true, price: true } },
        },
      }),
    ]);

    res.json({
      totals: {
        users: totalUsers,
        farmers,
        buyers,
        admins,
        listings: totalListings,
        orders: totalOrders,
        pendingOrders,
        deliveredOrders,
        crops: totalCrops,
        livestock: totalLivestock,
        messages: totalMessages,
        conversations: totalConversations,
      },
      recentUsers,
      recentOrders,
    });
  } catch (err) {
    next(err);
  }
};

export const getReports = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const days = Math.min(Math.max(Number(req.query.days) || 30, 7), 90);
    const since = new Date();
    since.setDate(since.getDate() - days);

    const [users, orders, listings] = await Promise.all([
      prisma.user.findMany({
        where: { createdAt: { gte: since } },
        select: { createdAt: true, role: true },
      }),
      prisma.order.findMany({
        where: { createdAt: { gte: since } },
        include: { listing: { select: { price: true, name: true, category: true } } },
      }),
      prisma.listing.findMany({
        include: {
          _count: { select: { orders: true } },
          user: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const dayKey = (d: Date) => d.toISOString().slice(0, 10);
    const signupsByDay: Record<string, number> = {};
    const ordersByDay: Record<string, number> = {};
    const revenueByDay: Record<string, number> = {};

    for (let i = 0; i < days; i++) {
      const d = new Date();
      d.setDate(d.getDate() - (days - 1 - i));
      const key = dayKey(d);
      signupsByDay[key] = 0;
      ordersByDay[key] = 0;
      revenueByDay[key] = 0;
    }

    users.forEach((u: any) => {
      const key = dayKey(new Date(u.createdAt));
      if (key in signupsByDay) signupsByDay[key] += 1;
    });

    let estimatedRevenue = 0;
    const categoryCounts: Record<string, number> = {};

    orders.forEach((o: any) => {
      const key = dayKey(new Date(o.createdAt));
      if (key in ordersByDay) ordersByDay[key] += 1;
      const unit = parseFloat(String(o.listing?.price || '').replace(/[^0-9.]/g, '')) || 0;
      const line = unit * (o.quantity || 0);
      estimatedRevenue += line;
      if (key in revenueByDay) revenueByDay[key] += line;
      const cat = o.listing?.category || 'Other';
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    });

    const topListings = listings
      .map((l: any) => ({
        id: l.id,
        name: l.name,
        category: l.category,
        farmer: l.user?.name,
        orderCount: l._count.orders,
        price: l.price,
      }))
      .sort((a: any, b: any) => b.orderCount - a.orderCount)
      .slice(0, 10);

    res.json({
      periodDays: days,
      signupsByDay,
      ordersByDay,
      revenueByDay,
      estimatedRevenue,
      ordersByStatus: {
        pending: orders.filter((o: any) => o.status === 'pending').length,
        delivered: orders.filter((o: any) => o.status === 'delivered').length,
        other: orders.filter((o: any) => o.status !== 'pending' && o.status !== 'delivered').length,
      },
      categoryCounts,
      topListings,
      newUsersInPeriod: users.length,
      newOrdersInPeriod: orders.length,
    });
  } catch (err) {
    next(err);
  }
};

export const listUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const { role, search } = req.query;

    const where: any = {};
    if (role && role !== 'ALL') where.role = String(role).toUpperCase();
    if (search) {
      where.OR = [
        { name: { contains: String(search), mode: 'insensitive' } },
        { email: { contains: String(search), mode: 'insensitive' } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            listings: true,
            orders: true,
            crops: true,
            livestock: true,
          },
        },
      },
    });

    res.json(users);
  } catch (err) {
    next(err);
  }
};

export const updateUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const id = Number(req.params.id);
    const adminId = (req as any).user.id;
    const { name, role, password } = req.body;

    if (id === adminId && role && String(role).toUpperCase() !== 'ADMIN') {
      return res.status(400).json({ message: 'You cannot remove your own admin role' });
    }

    const data: any = {};
    if (name) data.name = String(name).trim();
    if (role) {
      const normalized = String(role).toUpperCase();
      if (!['FARMER', 'BUYER', 'ADMIN'].includes(normalized)) {
        return res.status(400).json({ message: 'Invalid role' });
      }
      data.role = normalized;
    }
    if (password) {
      if (String(password).length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
      }
      data.password = bcrypt.hashSync(String(password), 10);
    }

    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true, createdAt: true, updatedAt: true },
    });

    res.json(user);
  } catch (err) {
    next(err);
  }
};

export const deleteUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const id = Number(req.params.id);
    const adminId = (req as any).user.id;

    if (id === adminId) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return res.status(404).json({ message: 'User not found' });

    await prisma.$transaction(async (tx: any) => {
      const listings = await tx.listing.findMany({ where: { userId: id }, select: { id: true } });
      const listingIds = listings.map((l: any) => l.id);

      if (listingIds.length) {
        await tx.cartItem.deleteMany({ where: { listingId: { in: listingIds } } });
        await tx.order.deleteMany({ where: { listingId: { in: listingIds } } });
      }

      await tx.cartItem.deleteMany({ where: { userId: id } });
      await tx.order.deleteMany({ where: { userId: id } });
      await tx.message.deleteMany({ where: { senderId: id } });
      await tx.conversation.deleteMany({
        where: { OR: [{ buyerId: id }, { farmerId: id }] },
      });
      await tx.activity.deleteMany({ where: { userId: id } });
      await tx.listing.deleteMany({ where: { userId: id } });
      await tx.crop.deleteMany({ where: { userId: id } });
      await tx.livestock.deleteMany({ where: { userId: id } });
      await tx.user.delete({ where: { id } });
    });

    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    next(err);
  }
};

export const listContent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const type = String(req.query.type || 'listings');

    if (type === 'orders') {
      const orders = await prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          listing: {
            select: {
              id: true,
              name: true,
              category: true,
              price: true,
              user: { select: { id: true, name: true } },
            },
          },
        },
      });
      return res.json(orders);
    }

    if (type === 'crops') {
      const crops = await prisma.crop.findMany({
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, name: true, email: true } }, listing: true },
      });
      return res.json(crops);
    }

    if (type === 'livestock') {
      const livestock = await prisma.livestock.findMany({
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, name: true, email: true } }, listing: true },
      });
      return res.json(livestock);
    }

    const listings = await prisma.listing.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        _count: { select: { orders: true, cartItems: true } },
      },
    });
    res.json(listings);
  } catch (err) {
    next(err);
  }
};

export const updateOrderStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const id = Number(req.params.id);
    const status = String(req.body.status || '').toLowerCase();
    if (!['pending', 'delivered', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Status must be pending, delivered, or cancelled' });
    }

    const order = await prisma.order.update({
      where: { id },
      data: { status },
      include: {
        user: { select: { id: true, name: true, email: true } },
        listing: { select: { id: true, name: true, price: true } },
      },
    });
    res.json(order);
  } catch (err) {
    next(err);
  }
};

export const deleteListing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const id = Number(req.params.id);

    await prisma.$transaction(async (tx: any) => {
      await tx.cartItem.deleteMany({ where: { listingId: id } });
      await tx.order.deleteMany({ where: { listingId: id } });
      await tx.conversation.updateMany({ where: { listingId: id }, data: { listingId: null } });
      await tx.listing.delete({ where: { id } });
    });

    res.json({ success: true, message: 'Listing deleted' });
  } catch (err) {
    next(err);
  }
};

export const deleteCrop = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const id = Number(req.params.id);
    const crop = await prisma.crop.findUnique({ where: { id }, include: { listing: true } });
    if (!crop) return res.status(404).json({ message: 'Crop not found' });

    await prisma.$transaction(async (tx: any) => {
      if (crop.listing) {
        await tx.cartItem.deleteMany({ where: { listingId: crop.listing.id } });
        await tx.order.deleteMany({ where: { listingId: crop.listing.id } });
        await tx.listing.delete({ where: { id: crop.listing.id } });
      }
      await tx.crop.delete({ where: { id } });
    });

    res.json({ success: true, message: 'Crop deleted' });
  } catch (err) {
    next(err);
  }
};

export const deleteLivestock = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const id = Number(req.params.id);
    const item = await prisma.livestock.findUnique({ where: { id }, include: { listing: true } });
    if (!item) return res.status(404).json({ message: 'Livestock not found' });

    await prisma.$transaction(async (tx: any) => {
      if (item.listing) {
        await tx.cartItem.deleteMany({ where: { listingId: item.listing.id } });
        await tx.order.deleteMany({ where: { listingId: item.listing.id } });
        await tx.listing.delete({ where: { id: item.listing.id } });
      }
      await tx.livestock.delete({ where: { id } });
    });

    res.json({ success: true, message: 'Livestock deleted' });
  } catch (err) {
    next(err);
  }
};

export const createAdminUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'name, email, and password are required' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(400).json({ message: 'User exists' });

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: bcrypt.hashSync(String(password), 10),
        role: 'ADMIN',
      },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
};
