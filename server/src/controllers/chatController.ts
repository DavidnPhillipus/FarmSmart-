import { NextFunction, Request, Response } from 'express';

const conversationInclude = {
  buyer: { select: { id: true, name: true, role: true } },
  farmer: { select: { id: true, name: true, role: true } },
  listing: { select: { id: true, name: true, category: true, image: true, price: true } },
  messages: {
    orderBy: { createdAt: 'desc' as const },
    take: 1,
    select: {
      id: true,
      body: true,
      senderId: true,
      read: true,
      createdAt: true,
    },
  },
};

function assertParticipant(conversation: { buyerId: number; farmerId: number }, userId: number) {
  return conversation.buyerId === userId || conversation.farmerId === userId;
}

export const listConversations = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const userId = (req as any).user.id;

    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ buyerId: userId }, { farmerId: userId }],
      },
      include: conversationInclude,
      orderBy: { updatedAt: 'desc' },
    });

    const withUnread = await Promise.all(
      conversations.map(async (conversation: any) => {
        const unreadCount = await prisma.message.count({
          where: {
            conversationId: conversation.id,
            senderId: { not: userId },
            read: false,
          },
        });

        const otherUser =
          conversation.buyerId === userId ? conversation.farmer : conversation.buyer;

        return {
          id: conversation.id,
          listing: conversation.listing,
          otherUser,
          lastMessage: conversation.messages[0] || null,
          unreadCount,
          updatedAt: conversation.updatedAt,
          createdAt: conversation.createdAt,
        };
      })
    );

    res.json(withUnread);
  } catch (err) {
    next(err);
  }
};

export const openConversation = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const userId = (req as any).user.id;
    const role = (req as any).user.role as string;
    const { listingId, farmerId, buyerId, initialMessage } = req.body;

    let resolvedBuyerId: number;
    let resolvedFarmerId: number;
    let resolvedListingId: number | null = listingId ? Number(listingId) : null;

    if (listingId) {
      const listing = await prisma.listing.findUnique({ where: { id: Number(listingId) } });
      if (!listing) return res.status(404).json({ message: 'Listing not found' });

      resolvedFarmerId = listing.userId;
      resolvedListingId = listing.id;

      if (role === 'BUYER') {
        resolvedBuyerId = userId;
        if (farmerId && Number(farmerId) !== listing.userId) {
          return res.status(400).json({ message: 'Farmer does not own this listing' });
        }
      } else if (role === 'FARMER') {
        if (listing.userId !== userId) {
          return res.status(403).json({ message: 'You can only chat about your listings' });
        }
        if (!buyerId) return res.status(400).json({ message: 'buyerId is required' });
        resolvedBuyerId = Number(buyerId);
        resolvedFarmerId = userId;
      } else {
        return res.status(403).json({ message: 'Invalid role' });
      }
    } else if (role === 'BUYER' && farmerId) {
      const farmer = await prisma.user.findUnique({ where: { id: Number(farmerId) } });
      if (!farmer || farmer.role !== 'FARMER') {
        return res.status(404).json({ message: 'Farmer not found' });
      }
      resolvedBuyerId = userId;
      resolvedFarmerId = farmer.id;
    } else if (role === 'FARMER' && buyerId) {
      const buyer = await prisma.user.findUnique({ where: { id: Number(buyerId) } });
      if (!buyer || buyer.role !== 'BUYER') {
        return res.status(404).json({ message: 'Buyer not found' });
      }
      resolvedBuyerId = buyer.id;
      resolvedFarmerId = userId;
    } else {
      return res.status(400).json({ message: 'Provide listingId or the other participant id' });
    }

    if (resolvedBuyerId === resolvedFarmerId) {
      return res.status(400).json({ message: 'Cannot start a conversation with yourself' });
    }

    let conversation = await prisma.conversation.findFirst({
      where: {
        buyerId: resolvedBuyerId,
        farmerId: resolvedFarmerId,
        listingId: resolvedListingId,
      },
      include: conversationInclude,
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          buyerId: resolvedBuyerId,
          farmerId: resolvedFarmerId,
          listingId: resolvedListingId,
        },
        include: conversationInclude,
      });
    }

    if (initialMessage && String(initialMessage).trim()) {
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          senderId: userId,
          body: String(initialMessage).trim(),
        },
      });

      const sender = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true },
      });
      const recipientId = userId === resolvedBuyerId ? resolvedFarmerId : resolvedBuyerId;
      await prisma.activity.create({
        data: {
          userId: recipientId,
          description: `New message from ${sender?.name || 'a user'}`,
          read: false,
        },
      });

      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { updatedAt: new Date() },
      });
    }

    const messages = await prisma.message.findMany({
      where: { conversationId: conversation.id },
      orderBy: { createdAt: 'asc' },
      include: { sender: { select: { id: true, name: true, role: true } } },
    });

    const otherUser =
      conversation.buyerId === userId ? conversation.farmer : conversation.buyer;

    res.json({
      id: conversation.id,
      listing: conversation.listing,
      otherUser,
      messages,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    });
  } catch (err) {
    next(err);
  }
};

export const getConversation = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const userId = (req as any).user.id;
    const conversationId = Number(req.params.id);

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        buyer: { select: { id: true, name: true, role: true } },
        farmer: { select: { id: true, name: true, role: true } },
        listing: { select: { id: true, name: true, category: true, image: true, price: true } },
      },
    });

    if (!conversation || !assertParticipant(conversation, userId)) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    const after = req.query.after ? new Date(String(req.query.after)) : null;

    const messages = await prisma.message.findMany({
      where: {
        conversationId,
        ...(after && !Number.isNaN(after.getTime()) ? { createdAt: { gt: after } } : {}),
      },
      orderBy: { createdAt: 'asc' },
      include: { sender: { select: { id: true, name: true, role: true } } },
    });

    await prisma.message.updateMany({
      where: {
        conversationId,
        senderId: { not: userId },
        read: false,
      },
      data: { read: true },
    });

    const otherUser =
      conversation.buyerId === userId ? conversation.farmer : conversation.buyer;

    res.json({
      id: conversation.id,
      listing: conversation.listing,
      otherUser,
      messages,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    });
  } catch (err) {
    next(err);
  }
};

export const sendMessage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma;
    const userId = (req as any).user.id;
    const conversationId = Number(req.params.id);
    const body = String(req.body?.body || '').trim();

    if (!body) return res.status(400).json({ message: 'Message body is required' });
    if (body.length > 2000) {
      return res.status(400).json({ message: 'Message is too long (max 2000 characters)' });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation || !assertParticipant(conversation, userId)) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: userId,
        body,
      },
      include: { sender: { select: { id: true, name: true, role: true } } },
    });

    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    const recipientId =
      conversation.buyerId === userId ? conversation.farmerId : conversation.buyerId;

    const sender = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true },
    });

    await prisma.activity.create({
      data: {
        userId: recipientId,
        description: `New message from ${sender?.name || 'a user'}: ${body.slice(0, 80)}`,
        read: false,
      },
    });

    res.status(201).json(message);
  } catch (err) {
    next(err);
  }
};
