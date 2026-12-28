/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    createPost,
    getPosts,
    getPublicPosts,
    getCachedPublicPosts,
    toggleLike,
    addComment,
    getPostComments,
    deletePost,
    updatePost,
    togglePostComments,
    getUserActivity,
    toggleCommentLike,
    editComment,
    deleteComment,
    searchUsers,
    getAllUsers,
    getPostLikers,
    markPostsAsRead,
    getUnreadPostCount,
    refreshFeed,
} from '@/app/actions/feed';

import { verifiedAuthSession } from '@/lib/auth-utils';
import { db } from '@/lib/db';
import { notifyAdmins } from '@/lib/notify-admins';
import { sendNotificationEmail } from '@/lib/send-notification-email';
import { enforceActionRateLimit } from '@/lib/action-rate-limit';
import { revalidateTag } from '@/lib/revalidate';

type MockTable = Record<string, jest.Mock>;

interface MockDb {
    post: MockTable;
    user: MockTable;
    notification: MockTable;
    like: MockTable;
    comment: MockTable;
    commentLike: MockTable;
    postReadStatus: MockTable;
    $queryRaw: jest.Mock;
}

jest.mock('next/cache', () => ({
    unstable_cache: <T extends (...args: any[]) => any>(fn: T) => fn,
}));

jest.mock('@/lib/revalidate', () => ({
    revalidateTag: jest.fn(),
}));

jest.mock('@/lib/auth-utils', () => ({
    verifiedAuthSession: jest.fn(),
}));

jest.mock('@/lib/permissions', () => ({
    isAdminRole: (role: unknown) => role === 'admin' || role === 'secretariat',
    canManageRole: (actor: string, target: string) => {
        const levels: Record<string, number> = {
            user: 0,
            admin: 1,
            secretariat: 2,
        };
        return (levels[actor] ?? -1) > (levels[target] ?? 99);
    },
}));

jest.mock('@/lib/db', () => ({
    db: {
        post: {},
        user: {},
        notification: {},
        like: {},
        comment: {},
        commentLike: {},
        postReadStatus: {},
        $queryRaw: jest.fn(),
    },
}));

jest.mock('@/lib/notify-admins', () => ({
    notifyAdmins: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/lib/send-notification-email', () => ({
    sendNotificationEmail: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/lib/action-rate-limit', () => ({
    enforceActionRateLimit: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/lib/rate-limit', () => ({
    RATE_LIMITS: {
        postCreate: { windowMs: 60_000, maxRequests: 8 },
        commentCreate: { windowMs: 60_000, maxRequests: 20 },
        likeToggle: { windowMs: 60_000, maxRequests: 80 },
    },
}));

const mockedVerifiedAuthSession = verifiedAuthSession as jest.Mock;
const mockedDb = db as unknown as MockDb;
const mockedNotifyAdmins = notifyAdmins as jest.Mock;
const mockedSendNotificationEmail = sendNotificationEmail as jest.Mock;
const mockedEnforceActionRateLimit = enforceActionRateLimit as jest.Mock;
const mockedRevalidateTag = revalidateTag as unknown as jest.Mock;

function mockSession(userId = 'user-1', name = 'Test User'): void {
    mockedVerifiedAuthSession.mockResolvedValue({
        session: {
            id: 'session-id',
            createdAt: new Date(),
            updatedAt: new Date(),
            userId,
            expiresAt: new Date(Date.now() + 86_400_000),
            token: 'token',
            ipAddress: null,
            userAgent: null,
            impersonatedBy: null,
        },
        user: {
            id: userId,
            name,
            email: `${name.toLowerCase().replace(/\s+/g, '')}@test.com`,
            emailVerified: true,
            cnershVerified: true,
            createdAt: new Date(),
            updatedAt: new Date(),
            image: null,
            role: 'user',
            banned: false,
            banReason: null,
            banExpires: null,
            welcomeEmailSent: false,
            gender: 'male',
            profession: null,
            title: null,
        },
    });
}

function mockUnauthorized(): void {
    mockedVerifiedAuthSession.mockRejectedValue(new Error('Unauthorized'));
}

function mockUser(
    id: string,
    name: string,
    extra?: Partial<{ email: string; role: string }>
): {
    id: string;
    name: string;
    image: null;
    profession: null;
    title: null;
    email: string;
    role: string;
} {
    return {
        id,
        name,
        image: null,
        profession: null,
        title: null,
        email: extra?.email ?? `${name}@test.com`,
        role: extra?.role ?? 'user',
    };
}

function makeFeedPostRow(
    overrides: Partial<{
        id: string;
        userId: string;
        userName: string;
        createdAt: Date;
        likes: unknown[];
        comments: unknown[];
        likeCount: number;
        commentCount: number;
    }> = {}
) {
    return {
        id: overrides.id ?? 'p1',
        content: 'Post content',
        image: null,
        video: null,
        images: [],
        videos: [],
        tags: [],
        linkUrl: null,
        linkType: null,
        commentsEnabled: true,
        createdAt: overrides.createdAt ?? new Date(),
        user: mockUser(
            overrides.userId ?? 'u1',
            overrides.userName ?? 'Alice'
        ),
        _count: {
            comments: overrides.commentCount ?? 0,
            likes: overrides.likeCount ?? 0,
        },
        likes: overrides.likes ?? [],
        comments: overrides.comments ?? [],
    };
}

beforeEach(() => {
    jest.clearAllMocks();
    mockedEnforceActionRateLimit.mockResolvedValue(undefined);

    mockedDb.post = {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
        update: jest.fn(),
    };
    mockedDb.user = {
        findUnique: jest.fn().mockResolvedValue({ role: 'user' }),
        findMany: jest.fn().mockResolvedValue([]),
    };
    mockedDb.notification = {
        create: jest.fn(),
        createMany: jest.fn(),
    };
    mockedDb.like = {
        findUnique: jest.fn().mockResolvedValue(null),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
    };
    mockedDb.comment = {
        findUnique: jest.fn().mockResolvedValue(null),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
        update: jest.fn(),
    };
    mockedDb.commentLike = {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
    };
    mockedDb.postReadStatus = {
        findMany: jest.fn().mockResolvedValue([]),
        createMany: jest.fn().mockResolvedValue({ count: 0 }),
    };
    mockedDb.$queryRaw = jest.fn();

    mockSession('user-1', 'Alice');
    mockedDb.user.findUnique = jest.fn().mockResolvedValue({ role: 'user' });
    mockedDb.post.findUnique = jest.fn().mockResolvedValue({
        id: 'p1',
        userId: 'user-1',
        deleted: false,
        commentsEnabled: true,
        user: { role: 'user', email: 'alice@test.com', name: 'Alice' },
    });
    mockedDb.comment.findUnique = jest.fn().mockResolvedValue({
        id: 'c1',
        userId: 'user-1',
        postId: 'p1',
        deleted: false,
        post: { deleted: false, commentsEnabled: true },
        user: { role: 'user', email: 'alice@test.com', name: 'Alice' },
    });
});

describe('createPost', () => {
    it('throws "Unauthorized" if user is not authenticated', async () => {
        mockUnauthorized();
        await expect(createPost({ content: 'Hello' })).rejects.toThrow(
            'Unauthorized'
        );
    });

    it('creates a post and returns serialised plain object', async () => {
        mockSession('user-1', 'Alice');
        const now = new Date('2024-01-01T00:00:00Z');
        const fakePost = {
            id: 'p1',
            content: 'Hello @Bob',
            image: null,
            video: null,
            images: [],
            videos: [],
            tags: [],
            linkUrl: null,
            linkType: null,
            commentsEnabled: true,
            userId: 'user-1',
            deleted: false,
            createdAt: now,
            updatedAt: now,
            user: mockUser('user-1', 'Alice'),
            _count: { comments: 0, likes: 0 },
        };

        mockedDb.post.create = jest.fn().mockResolvedValue(fakePost);
        mockedDb.user.findMany = jest.fn().mockResolvedValue([]);
        mockedDb.notification.createMany = jest.fn();

        const result = await createPost({
            content: 'Hello @Bob',
            tags: ['test'],
        });

        expect(mockedDb.post.create).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    content: 'Hello @Bob',
                    userId: 'user-1',
                    tags: ['test'],
                }),
            })
        );
        expect(result).toEqual({
            ...fakePost,
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
        });
        expect(mockedDb.notification.createMany).not.toHaveBeenCalled();
    });

    it('creates mention notifications for valid mentioned users', async () => {
        mockSession('user-1', 'Alice');
        const now = new Date();
        const fakePost = {
            id: 'p2',
            content: 'Hi @Bob and @Charlie',
            createdAt: now,
            updatedAt: now,
            user: mockUser('user-1', 'Alice'),
            _count: { comments: 0, likes: 0 },
        };
        mockedDb.post.create = jest.fn().mockResolvedValue(fakePost);
        mockedDb.user.findMany = jest.fn().mockResolvedValue([
            { id: 'bob-id', name: 'Bob', email: 'bob@test.com' },
            { id: 'charlie-id', name: 'Charlie', email: 'charlie@test.com' },
        ]);
        mockedDb.notification.createMany = jest.fn();

        await createPost({ content: 'Hi @Bob and @Charlie' });

        expect(mockedDb.notification.createMany).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.arrayContaining([
                    expect.objectContaining({
                        type: 'MENTION',
                        message: 'Alice mentioned you in a post',
                        link: '/feeds',
                        userId: 'bob-id',
                    }),
                    expect.objectContaining({
                        type: 'MENTION',
                        message: 'Alice mentioned you in a post',
                        link: '/feeds',
                        userId: 'charlie-id',
                    }),
                ]),
            })
        );
        expect(mockedSendNotificationEmail).toHaveBeenCalledTimes(2);
    });

    it('handles database error gracefully', async () => {
        mockSession();
        mockedDb.post.create = jest
            .fn()
            .mockRejectedValue(new Error('DB error'));

        const consoleErrorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => undefined);

        await expect(createPost({ content: 'test' })).rejects.toThrow(
            'Failed to save post'
        );

        consoleErrorSpy.mockRestore();
    });

    it('invalidates the public-posts cache after a successful create', async () => {
        mockSession();
        const now = new Date();
        mockedDb.post.create = jest.fn().mockResolvedValue({
            id: 'p1',
            content: 'Hello',
            image: null,
            video: null,
            images: [],
            videos: [],
            tags: [],
            linkUrl: null,
            linkType: null,
            commentsEnabled: true,
            userId: 'user-1',
            deleted: false,
            createdAt: now,
            updatedAt: now,
            user: mockUser('user-1', 'Alice'),
            _count: { comments: 0, likes: 0 },
        });

        await createPost({ content: 'Hello' });

        expect(mockedRevalidateTag).toHaveBeenCalledWith('public-posts');
    });
});

describe('getPosts', () => {
    it('rejects unauthenticated feed reads', async () => {
        mockUnauthorized();
        mockedDb.post.findMany = jest.fn();

        await expect(getPosts()).rejects.toThrow('Unauthorized');
        expect(mockedDb.post.findMany).not.toHaveBeenCalled();
    });

    it('returns paginated posts with recentActivity', async () => {
        mockedDb.post.findMany = jest.fn().mockResolvedValue([
            makeFeedPostRow({
                id: 'p1',
                userId: 'u1',
                userName: 'Alice',
                likeCount: 3,
                commentCount: 2,
                likes: [
                    {
                        userId: 'u2',
                        reactionType: 'Like',
                        user: { id: 'u2', name: 'Bob', image: null },
                    },
                    {
                        userId: 'u3',
                        reactionType: 'Like',
                        user: { id: 'u3', name: 'Charlie', image: null },
                    },
                ],
                comments: [
                    { user: { id: 'u2', name: 'Bob', image: null } },
                    { user: { id: 'u4', name: 'Dave', image: null } },
                ],
            }),
        ]);
        mockedDb.post.count = jest.fn().mockResolvedValue(1);
        mockedDb.postReadStatus.findMany = jest.fn().mockResolvedValue([]);

        const result = await getPosts(1, 10);

        expect(result.total).toBe(1);
        expect(result.pages).toBe(1);
        expect(result.posts).toHaveLength(1);

        const post = result.posts[0];
        expect(post.recentActivity.users).toHaveLength(3);
        expect(post.recentActivity.likeCount).toBe(3);
        expect(post.recentActivity.commentCount).toBe(2);
    });

    it("includes the viewer's own reaction even when it is older than the latest ten", async () => {
        mockedDb.post.findMany = jest.fn().mockResolvedValue([
            makeFeedPostRow({
                id: "p1",
                likes: Array.from({ length: 10 }, (_, index) => ({
                    userId: `other-${index}`,
                    reactionType: "Like",
                    user: { id: `other-${index}`, name: `Other ${index}`, image: null },
                })),
            }),
        ]);
        mockedDb.post.count = jest.fn().mockResolvedValue(1);
        mockedDb.postReadStatus.findMany = jest.fn().mockResolvedValue([]);
        mockedDb.like.findMany = jest.fn().mockResolvedValue([{
            postId: "p1",
            userId: "user-1",
            reactionType: "Love",
            user: { name: "Test User" },
        }]);

        const result = await getPosts(1, 10);

        expect(result.posts[0].likes).toEqual(expect.arrayContaining([
            expect.objectContaining({ userId: "user-1", reactionType: "Love", userName: "Test User" }),
        ]));
    });

    it('marks posts as unread when there is no read row', async () => {
        mockedDb.post.findMany = jest.fn().mockResolvedValue([
            makeFeedPostRow({ id: 'p1', userId: 'someone-else' }),
            makeFeedPostRow({ id: 'p2', userId: 'someone-else' }),
        ]);
        mockedDb.post.count = jest.fn().mockResolvedValue(2);
        mockedDb.postReadStatus.findMany = jest
            .fn()
            .mockResolvedValue([{ postId: 'p1' }]);

        const result = await getPosts(1, 10);

        expect(result.posts[0].isUnread).toBe(false);
        expect(result.posts[1].isUnread).toBe(true);
    });

    it("never marks the viewer's own posts as unread", async () => {
        mockedDb.post.findMany = jest.fn().mockResolvedValue([
            makeFeedPostRow({ id: 'own-post', userId: 'user-1' }),
        ]);
        mockedDb.post.count = jest.fn().mockResolvedValue(1);
        mockedDb.postReadStatus.findMany = jest.fn().mockResolvedValue([]);

        const result = await getPosts(1, 10);

        expect(result.posts[0].isUnread).toBe(false);
    });

    it('queries the community-wide feed (no userId filter)', async () => {
        mockedDb.post.findMany = jest.fn().mockResolvedValue([]);
        mockedDb.post.count = jest.fn().mockResolvedValue(0);

        await getPosts(1, 10);

        expect(mockedDb.post.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { deleted: false },
            })
        );
        expect(mockedDb.post.count).toHaveBeenCalledWith({
            where: { deleted: false },
        });
    });

    it('handles fetch error gracefully', async () => {
        mockedDb.post.findMany = jest
            .fn()
            .mockRejectedValue(new Error('fail'));
        mockedDb.post.count = jest.fn().mockResolvedValue(0);

        const consoleErrorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => undefined);

        const result = await getPosts(1, 10);
        expect(result).toEqual({ posts: [], total: 0, pages: 0 });

        consoleErrorSpy.mockRestore();
    });
});

describe('refreshFeed', () => {
    it('delegates to getPosts and returns the same shape', async () => {
        mockedDb.post.findMany = jest.fn().mockResolvedValue([makeFeedPostRow()]);
        mockedDb.post.count = jest.fn().mockResolvedValue(1);
        mockedDb.postReadStatus.findMany = jest.fn().mockResolvedValue([]);

        const result = await refreshFeed(1, 20);

        expect(result.posts).toHaveLength(1);
        expect(result.total).toBe(1);
        expect(mockedDb.post.findMany).toHaveBeenCalledWith(
            expect.objectContaining({ take: 20 })
        );
    });

    it('propagates Unauthorized from getPosts', async () => {
        mockUnauthorized();
        await expect(refreshFeed()).rejects.toThrow('Unauthorized');
    });
});

describe('markPostsAsRead', () => {
    it('throws Unauthorized when not authenticated', async () => {
        mockUnauthorized();
        await expect(markPostsAsRead(['p1', 'p2'])).rejects.toThrow(
            'Unauthorized'
        );
        expect(mockedDb.postReadStatus.createMany).not.toHaveBeenCalled();
    });

    it('returns count 0 for invalid input', async () => {
        mockSession();
        const result = await markPostsAsRead([] as unknown as string[]);
        expect(result).toEqual({ count: 0 });
        expect(mockedDb.postReadStatus.createMany).not.toHaveBeenCalled();
    });

    it("skips the user's own posts and inserts the rest", async () => {
        mockSession();
        mockedDb.post.findMany = jest
            .fn()
            .mockResolvedValue([{ id: 'own-post' }]);
        mockedDb.postReadStatus.createMany = jest
            .fn()
            .mockResolvedValue({ count: 1 });

        const result = await markPostsAsRead(['own-post', 'other-post']);

        expect(mockedDb.postReadStatus.createMany).toHaveBeenCalledWith({
            data: [{ userId: 'user-1', postId: 'other-post' }],
            skipDuplicates: true,
        });
        expect(result).toEqual({ count: 1 });
    });

    it("returns count 0 without inserting if all posts are the user's own", async () => {
        mockSession();
        mockedDb.post.findMany = jest
            .fn()
            .mockResolvedValue([{ id: 'own-post' }]);
        mockedDb.postReadStatus.createMany = jest.fn();

        const result = await markPostsAsRead(['own-post']);

        expect(result).toEqual({ count: 0 });
        expect(mockedDb.postReadStatus.createMany).not.toHaveBeenCalled();
    });

    it('swallows database errors and returns count 0', async () => {
        mockSession();
        mockedDb.post.findMany = jest.fn().mockResolvedValue([]);
        mockedDb.postReadStatus.createMany = jest
            .fn()
            .mockRejectedValue(new Error('boom'));

        const consoleErrorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => undefined);

        const result = await markPostsAsRead(['p1']);
        expect(result).toEqual({ count: 0 });

        consoleErrorSpy.mockRestore();
    });
});

describe('getUnreadPostCount', () => {
    it('returns 0 when not authenticated', async () => {
        mockUnauthorized();
        expect(await getUnreadPostCount()).toBe(0);
        expect(mockedDb.post.count).not.toHaveBeenCalled();
    });

    it('returns the Prisma count', async () => {
        mockSession();
        mockedDb.post.count = jest.fn().mockResolvedValue(7);
        expect(await getUnreadPostCount()).toBe(7);
        expect(mockedDb.post.count).toHaveBeenCalledWith(
            expect.objectContaining({
                where: expect.objectContaining({
                    deleted: false,
                    userId: { not: 'user-1' },
                    readStatuses: { none: { userId: 'user-1' } },
                }),
            })
        );
    });

    it('returns 0 on database error', async () => {
        mockSession();
        mockedDb.post.count = jest.fn().mockRejectedValue(new Error('fail'));
        const consoleErrorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => undefined);
        expect(await getUnreadPostCount()).toBe(0);
        consoleErrorSpy.mockRestore();
    });
});

describe('getPublicPosts', () => {
    it('returns public posts with limited likes', async () => {
        mockedDb.post.findMany = jest.fn().mockResolvedValue([
            {
                id: 'pp1',
                content: 'Public',
                user: mockUser('u1', 'Alice'),
                _count: { comments: 0, likes: 0 },
                likes: [{ reactionType: 'Like' }],
                createdAt: new Date(), // FIXED: Added missing createdAt
            },
        ]);

        const posts = await getPublicPosts(5);
        expect(posts).toHaveLength(1);
        expect(posts[0].likes).toEqual([{ reactionType: 'Like' }]);
    });

    it('returns empty array on error', async () => {
        mockedDb.post.findMany = jest
            .fn()
            .mockRejectedValue(new Error('fail'));
        const consoleErrorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => undefined);
        expect(await getPublicPosts()).toEqual([]);
        consoleErrorSpy.mockRestore();
    });
});

describe('getCachedPublicPosts', () => {
    it('delegates to getPublicPosts (cache is transparent in tests)', async () => {
        mockedDb.post.findMany = jest.fn().mockResolvedValue([
            {
                id: 'pp1',
                content: 'Public',
                user: mockUser('u1', 'Alice'),
                _count: { comments: 0, likes: 0 },
                likes: [{ reactionType: 'Like' }],
                createdAt: new Date(), // FIXED: Added missing createdAt
            },
        ]);

        const posts = await getCachedPublicPosts(20);

        expect(posts).toHaveLength(1);
        expect(posts[0].likes).toEqual([{ reactionType: 'Like' }]);
        expect(mockedDb.post.findMany).toHaveBeenCalledWith(
            expect.objectContaining({ take: 20 })
        );
    });

    it('returns an empty array when the underlying query fails', async () => {
        mockedDb.post.findMany = jest
            .fn()
            .mockRejectedValue(new Error('fail'));
        const consoleErrorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => undefined);

        const posts = await getCachedPublicPosts(20);
        expect(posts).toEqual([]);

        consoleErrorSpy.mockRestore();
    });
});

describe('public-posts cache invalidation', () => {
    it('createPost invalidates the public-posts tag', async () => {
        mockSession();
        const now = new Date();
        mockedDb.post.create = jest.fn().mockResolvedValue({
            id: 'p1',
            content: 'Hello',
            image: null,
            video: null,
            images: [],
            videos: [],
            tags: [],
            linkUrl: null,
            linkType: null,
            commentsEnabled: true,
            userId: 'user-1',
            deleted: false,
            createdAt: now,
            updatedAt: now,
            user: mockUser('user-1', 'Alice'),
            _count: { comments: 0, likes: 0 },
        });

        await createPost({ content: 'Hello' });

        expect(mockedRevalidateTag).toHaveBeenCalledWith('public-posts');
    });

    it('updatePost invalidates the public-posts tag', async () => {
        mockSession('user-1');
        mockedDb.post.findUnique = jest
            .fn()
            .mockResolvedValue({ userId: 'user-1', deleted: false });
        mockedDb.post.update = jest
            .fn()
            .mockResolvedValue({ id: 'p1', content: 'Updated', createdAt: new Date(), updatedAt: new Date() });

        await updatePost('p1', { content: 'Updated' });

        expect(mockedRevalidateTag).toHaveBeenCalledWith('public-posts');
    });

    it('deletePost invalidates the public-posts tag', async () => {
        mockSession('user-1');
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-1',
            deleted: false,
            user: { role: 'user' },
        });
        mockedDb.user.findUnique = jest.fn().mockResolvedValue({ role: 'user' });
        mockedDb.post.update = jest.fn().mockResolvedValue(undefined);

        await deletePost('p1');

        expect(mockedRevalidateTag).toHaveBeenCalledWith('public-posts');
    });

    it('togglePostComments invalidates the public-posts tag', async () => {
        mockSession('user-1');
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-1',
            deleted: false,
            commentsEnabled: true,
        });
        mockedDb.post.update = jest
            .fn()
            .mockResolvedValue({ commentsEnabled: false });

        await togglePostComments('p1');

        expect(mockedRevalidateTag).toHaveBeenCalledWith('public-posts');
    });
});

describe('toggleLike', () => {
    const postId = 'post-1';

    it('throws if not authenticated', async () => {
        mockUnauthorized();
        await expect(toggleLike(postId)).rejects.toThrow('Unauthorized');
    });

    it('creates a like and sends notifications when no existing like', async () => {
        mockSession('user-2', 'Bob');
        mockedDb.like.findUnique = jest.fn().mockResolvedValue(null);
        mockedDb.like.create = jest.fn().mockResolvedValue({ id: 'like-1' });
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-1',
            deleted: false,
            user: { role: 'user', email: 'alice@test.com', name: 'Alice' },
        });
        mockedDb.notification.create = jest.fn();

        const result = await toggleLike(postId, 'Like');
        expect(result).toEqual({ liked: true, reactionType: 'Like' });
        expect(mockedDb.notification.create).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    type: 'LIKE',
                    message: 'Bob reacted to your post',
                    userId: 'user-1',
                }),
            })
        );
        expect(mockedSendNotificationEmail).toHaveBeenCalledWith(
            expect.objectContaining({
                to: 'alice@test.com',
                notificationType: 'LIKE',
            })
        );
        expect(mockedNotifyAdmins).toHaveBeenCalled();
    });

    it('removes like if same reaction exists', async () => {
        mockSession('user-2');
        mockedDb.like.findUnique = jest.fn().mockResolvedValue({
            id: 'like-1',
            reactionType: 'Like',
        });
        mockedDb.like.delete = jest.fn().mockResolvedValue(undefined);

        const result = await toggleLike(postId, 'Like');
        expect(result).toEqual({ liked: false, reactionType: null });
        expect(mockedDb.like.delete).toHaveBeenCalled();
    });

    it('removes an existing reaction when the picker sends null', async () => {
        mockSession('user-2');
        mockedDb.like.findUnique = jest.fn().mockResolvedValue({
            id: 'like-1',
            reactionType: 'Love',
        });
        mockedDb.like.delete = jest.fn().mockResolvedValue(undefined);

        const result = await toggleLike(postId, null);
        expect(result).toEqual({ liked: false, reactionType: null });
        expect(mockedDb.like.delete).toHaveBeenCalledWith({ where: { id: 'like-1' } });
    });

    it('does not decrement or create a row when removing a missing reaction', async () => {
        mockSession('user-2');
        mockedDb.like.findUnique = jest.fn().mockResolvedValue(null);

        const result = await toggleLike(postId, null);
        expect(result).toEqual({ liked: false, reactionType: null });
        expect(mockedDb.like.create).not.toHaveBeenCalled();
    });

    it('updates reaction if different', async () => {
        mockSession('user-2');
        mockedDb.like.findUnique = jest.fn().mockResolvedValue({
            id: 'like-1',
            reactionType: 'Like',
        });
        mockedDb.like.update = jest.fn().mockResolvedValue(undefined);

        const result = await toggleLike(postId, 'Dislike');
        expect(result).toEqual({ liked: true, reactionType: 'Dislike' });
        expect(mockedDb.like.update).toHaveBeenCalledWith({
            where: { id: 'like-1' },
            data: { reactionType: 'Dislike' },
        });
    });

    it('does not notify admins if post is by admin', async () => {
        mockSession('user-2', 'Bob');
        mockedDb.like.findUnique = jest.fn().mockResolvedValue(null);
        mockedDb.like.create = jest.fn().mockResolvedValue({});
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            userId: 'admin-1',
            deleted: false,
            user: { role: 'admin', email: 'admin@test.com', name: 'Admin' },
        });
        mockedDb.notification.create = jest.fn();

        await toggleLike(postId, 'Like');
        expect(mockedNotifyAdmins).not.toHaveBeenCalled();
    });
});

describe('addComment', () => {
    it('throws if not authenticated', async () => {
        mockUnauthorized();
        await expect(addComment('p1', 'Nice')).rejects.toThrow('Unauthorized');
    });

    it('creates comment and notifies post owner and parent', async () => {
        mockSession('user-2', 'Bob');
        const comment = {
            id: 'c1',
            content: 'Nice',
            user: { id: 'user-2', name: 'Bob', image: null, role: 'user' },
            createdAt: new Date(), // FIXED: Added missing createdAt
        };
        mockedDb.comment.create = jest.fn().mockResolvedValue(comment);
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-1',
            deleted: false,
            commentsEnabled: true,
            user: { role: 'user', email: 'alice@test.com', name: 'Alice' },
        });
        mockedDb.comment.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-3',
            postId: 'p1',
            deleted: false,
            user: { email: 'parent@test.com', name: 'ParentUser' },
        });
        mockedDb.user.findMany = jest.fn().mockResolvedValue([]);
        mockedDb.notification.create = jest.fn();
        mockedDb.notification.createMany = jest.fn();

        await addComment('p1', 'Nice', 'parent-1');

        expect(mockedDb.notification.create).toHaveBeenCalledTimes(2);
        expect(mockedSendNotificationEmail).toHaveBeenCalledTimes(2);
        expect(mockedNotifyAdmins).toHaveBeenCalled();
    });

    it('creates mention notifications from comment content', async () => {
        mockSession('user-2', 'Bob');
        mockedDb.comment.create = jest.fn().mockResolvedValue({
            id: 'c2',
            content: 'Hey @Dave',
            user: { id: 'user-2', name: 'Bob', image: null, role: 'user' },
            createdAt: new Date(), // FIXED: Added missing createdAt
        });
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-2',
            deleted: false,
            commentsEnabled: true,
            user: { role: 'user', email: 'bob@test.com', name: 'Bob' },
        });
        mockedDb.comment.findUnique = jest.fn().mockResolvedValue(null);
        mockedDb.user.findMany = jest.fn().mockResolvedValue([
            { id: 'dave-id', name: 'Dave', email: 'dave@test.com' },
        ]);
        mockedDb.notification.create = jest.fn();
        mockedDb.notification.createMany = jest.fn();

        await addComment('p1', 'Hey @Dave');

        expect(mockedDb.notification.createMany).toHaveBeenCalledWith({
            data: expect.arrayContaining([
                expect.objectContaining({
                    type: 'MENTION',
                    message: 'Bob mentioned you in a comment',
                    userId: 'dave-id',
                }),
            ]),
        });
    });

    it('rejects comments when the post is closed', async () => {
        mockSession('user-2');
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            deleted: false,
            commentsEnabled: false,
            userId: 'user-1',
            user: { role: 'user' },
        });
        mockedDb.comment.create = jest.fn();

        await expect(addComment('p1', 'No')).rejects.toThrow(
            'Comments are closed'
        );
        expect(mockedDb.comment.create).not.toHaveBeenCalled();
    });

    it('rejects a parent comment from a different post', async () => {
        mockSession('user-2');
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-1',
            deleted: false,
            commentsEnabled: true,
            user: { role: 'user', email: 'alice@test.com', name: 'Alice' },
        });
        mockedDb.comment.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-3',
            postId: 'other-post',
            deleted: false,
            user: { email: null, name: 'Other' },
        });

        await expect(addComment('p1', 'No', 'c1')).rejects.toThrow(
            'Invalid parent comment'
        );
    });
});

describe('getPostComments', () => {
    it('fetches comments with nested replies', async () => {
        const mockComments = [
            {
                id: 'c1',
                content: 'Parent',
                user: mockUser('u1', 'Alice'),
                _count: { commentLikes: 1, replies: 1 },
                commentLikes: [
                    { userId: 'u2', isDislike: false, reactionType: 'Like' },
                ],
                createdAt: new Date(), // FIXED: Added missing createdAt
                replies: [
                    {
                        id: 'r1',
                        content: 'Child',
                        user: mockUser('u2', 'Bob'),
                        _count: { commentLikes: 0 },
                        commentLikes: [],
                        createdAt: new Date(), // FIXED: Added missing createdAt
                    },
                ],
            },
        ];
        mockedDb.comment.findMany = jest.fn().mockResolvedValue(mockComments);

        const comments = await getPostComments('p1');
        expect(comments).toHaveLength(1);
        expect(comments[0].replies).toHaveLength(1);
    });
});

describe('deletePost', () => {
    it('throws if post not found', async () => {
        mockSession();
        mockedDb.post.findUnique = jest.fn().mockResolvedValue(null);
        await expect(deletePost('p1')).rejects.toThrow('Post not found');
    });

    it('allows owner to delete', async () => {
        mockSession('user-1');
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-1',
            deleted: false,
            user: { role: 'user' },
        });
        mockedDb.user.findUnique = jest.fn().mockResolvedValue({ role: 'user' });
        mockedDb.post.update = jest.fn().mockResolvedValue(undefined);

        const result = await deletePost('p1');
        expect(result.success).toBe(true);
    });

    it('allows admin to delete', async () => {
        mockSession('admin-id');
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            userId: 'other-user',
            deleted: false,
            user: { role: 'user' },
        });
        mockedDb.user.findUnique = jest
            .fn()
            .mockResolvedValue({ role: 'admin' });
        mockedDb.post.update = jest.fn().mockResolvedValue(undefined);
        await deletePost('p1');
        expect(mockedDb.post.update).toHaveBeenCalled();
    });

    it('throws Forbidden for non-owner non-admin', async () => {
        mockSession('user-2');
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-1',
            deleted: false,
            user: { role: 'user' },
        });
        mockedDb.user.findUnique = jest.fn().mockResolvedValue({ role: 'user' });
        await expect(deletePost('p1')).rejects.toThrow('Forbidden');
    });

    it('prevents an admin from deleting a secretariat post', async () => {
        mockSession('admin-id');
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            userId: 'super-id',
            deleted: false,
            user: { role: 'secretariat' },
        });
        mockedDb.user.findUnique = jest
            .fn()
            .mockResolvedValue({ role: 'admin' });
        mockedDb.post.update = jest.fn();

        await expect(deletePost('p1')).rejects.toThrow('Forbidden');
        expect(mockedDb.post.update).not.toHaveBeenCalled();
    });
});

describe('updatePost', () => {
    it('updates if owner', async () => {
        mockSession('user-1');
        mockedDb.post.findUnique = jest
            .fn()
            .mockResolvedValue({ userId: 'user-1', deleted: false });
        mockedDb.post.update = jest
            .fn()
            .mockResolvedValue({ id: 'p1', content: 'Updated', createdAt: new Date(), updatedAt: new Date() }); // FIXED: Added missing dates
        await updatePost('p1', { content: 'Updated', tags: ['new'] });
        expect(mockedDb.post.update).toHaveBeenCalledWith({
            where: { id: 'p1' },
            data: { content: 'Updated', tags: ['new'] },
        });
    });

    it('throws Forbidden if not owner', async () => {
        mockSession('user-2');
        mockedDb.post.findUnique = jest
            .fn()
            .mockResolvedValue({ userId: 'user-1', deleted: false });
        await expect(updatePost('p1', { content: 'No' })).rejects.toThrow(
            'Forbidden'
        );
    });
});

describe('togglePostComments', () => {
    it('toggles commentsEnabled and returns new value', async () => {
        mockSession('user-1');
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-1',
            deleted: false,
            commentsEnabled: true,
        });
        mockedDb.post.update = jest
            .fn()
            .mockResolvedValue({ commentsEnabled: false });

        const result = await togglePostComments('p1');
        expect(result.commentsEnabled).toBe(false);
    });

    it('throws if not owner', async () => {
        mockSession('user-2');
        mockedDb.post.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-1',
            deleted: false,
            commentsEnabled: true,
        });
        await expect(togglePostComments('p1')).rejects.toThrow('Forbidden');
    });
});

describe('getUserActivity', () => {
    it('aggregates posts, comments, likes and returns sorted for the session user', async () => {
        mockSession('user-1');
        mockedDb.post.findMany = jest.fn().mockResolvedValue([
            {
                id: 'p1',
                content: 'Post content',
                createdAt: new Date('2024-01-02'),
            },
        ]);
        mockedDb.comment.findMany = jest.fn().mockResolvedValue([
            {
                id: 'c1',
                content: 'Comment',
                createdAt: new Date('2024-01-01'),
                post: { id: 'p1', content: 'Post' },
            },
        ]);
        mockedDb.like.findMany = jest.fn().mockResolvedValue([
            {
                id: 'l1',
                reactionType: 'Like',
                createdAt: new Date('2024-01-03'),
                post: { id: 'p1', content: 'Post' },
            },
        ]);

        const activities = await getUserActivity(5);
        expect(activities).toHaveLength(3);
        expect(activities[0].type).toBe('reaction');
        expect(activities[1].type).toBe('post');
        expect(activities[2].type).toBe('comment');

        expect(mockedDb.post.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { userId: 'user-1', deleted: false },
                take: 5,
            })
        );
        expect(mockedDb.comment.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    userId: 'user-1',
                    deleted: false,
                    post: { deleted: false },
                },
                take: 5,
            })
        );
        expect(mockedDb.like.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { userId: 'user-1', post: { deleted: false } },
                take: 5,
            })
        );
    });

    it('throws Unauthorized when not authenticated', async () => {
        mockUnauthorized();
        await expect(getUserActivity()).rejects.toThrow('Unauthorized');
    });

    it('returns empty array on error', async () => {
        mockSession('user-1');
        mockedDb.post.findMany = jest
            .fn()
            .mockRejectedValue(new Error('fail'));
        mockedDb.comment.findMany = jest.fn().mockResolvedValue([]);
        mockedDb.like.findMany = jest.fn().mockResolvedValue([]);

        const consoleErrorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => undefined);
        expect(await getUserActivity()).toEqual([]);
        consoleErrorSpy.mockRestore();
    });
});

describe('toggleCommentLike', () => {
    const commentId = 'c1';

    it('throws if not authenticated', async () => {
        mockUnauthorized();
        await expect(toggleCommentLike(commentId)).rejects.toThrow(
            'Unauthorized'
        );
    });

    it('removes like if same reaction exists', async () => {
        mockSession('user-2');
        mockedDb.commentLike.findUnique = jest
            .fn()
            .mockResolvedValue({ id: 'cl1', reactionType: 'Like' });
        mockedDb.commentLike.delete = jest.fn().mockResolvedValue(undefined);

        const result = await toggleCommentLike(commentId, false, 'Like');
        expect(result).toEqual({ action: 'removed', reactionType: null });
    });

    it('creates like and notifies comment owner', async () => {
        mockSession('user-2', 'Bob');
        mockedDb.commentLike.findUnique = jest.fn().mockResolvedValue(null);
        mockedDb.commentLike.create = jest.fn().mockResolvedValue({});
        mockedDb.comment.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-1',
            deleted: false,
            post: { deleted: false },
            user: { email: 'alice@test.com', name: 'Alice' },
        });
        mockedDb.notification.create = jest.fn();

        const result = await toggleCommentLike(commentId, false, 'Like');
        expect(result).toEqual({ action: 'reacted', reactionType: 'Like' });
        expect(mockedDb.notification.create).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    type: 'LIKE',
                    message: 'Bob liked your comment',
                    userId: 'user-1',
                }),
            })
        );
    });

    it('updates reaction if different', async () => {
        mockSession('user-2');
        mockedDb.commentLike.findUnique = jest
            .fn()
            .mockResolvedValue({ id: 'cl1', reactionType: 'Like' });
        mockedDb.commentLike.update = jest.fn().mockResolvedValue({});

        const result = await toggleCommentLike(commentId, false, 'Heart');
        expect(result).toEqual({ action: 'reacted', reactionType: 'Heart' });
        expect(mockedDb.commentLike.update).toHaveBeenCalledWith({
            where: { id: 'cl1' },
            data: { reactionType: 'Heart', isDislike: false },
        });
    });
});

describe('editComment', () => {
    it('edits own comment', async () => {
        mockSession('user-1');
        mockedDb.comment.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-1',
            deleted: false,
            post: { deleted: false, commentsEnabled: true },
            user: { role: 'user' },
        });
        mockedDb.comment.update = jest
            .fn()
            .mockResolvedValue({ id: 'c1', content: 'new', createdAt: new Date() }); // FIXED: Added missing createdAt
        const result = await editComment('c1', 'new');
        expect(result).toHaveProperty('content', 'new');
    });

    it('throws if not owner', async () => {
        mockSession('user-2');
        mockedDb.comment.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-1',
            deleted: false,
            post: { deleted: false, commentsEnabled: true },
            user: { role: 'user' },
        });
        await expect(editComment('c1', 'new')).rejects.toThrow('Forbidden');
    });
});

describe('deleteComment', () => {
    it('allows owner to delete', async () => {
        mockSession('user-1');
        mockedDb.comment.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-1',
            deleted: false,
            post: { deleted: false },
            user: { role: 'user' },
        });
        mockedDb.user.findUnique = jest.fn().mockResolvedValue({ role: 'user' });
        mockedDb.comment.update = jest.fn().mockResolvedValue({});
        const result = await deleteComment('c1');
        expect(result.success).toBe(true);
    });

    it('allows admin to delete', async () => {
        mockSession('admin-id');
        mockedDb.comment.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-2',
            deleted: false,
            post: { deleted: false },
            user: { role: 'user' },
        });
        mockedDb.user.findUnique = jest
            .fn()
            .mockResolvedValue({ role: 'admin' });
        mockedDb.comment.update = jest.fn().mockResolvedValue({});
        await deleteComment('c1');
        expect(mockedDb.comment.update).toHaveBeenCalled();
    });

    it('throws Forbidden for non-owner non-admin', async () => {
        mockSession('user-3');
        mockedDb.comment.findUnique = jest.fn().mockResolvedValue({
            userId: 'user-2',
            deleted: false,
            post: { deleted: false },
            user: { role: 'user' },
        });
        mockedDb.user.findUnique = jest.fn().mockResolvedValue({ role: 'user' });
        await expect(deleteComment('c1')).rejects.toThrow('Forbidden');
    });
});

describe('searchUsers', () => {
    it('returns matching users excluding current', async () => {
        mockSession('user-1');
        mockedDb.user.findMany = jest
            .fn()
            .mockResolvedValue([{ id: 'user-2', name: 'Bob', image: null }]);

        const users = await searchUsers('Bob');
        expect(users).toHaveLength(1);
        expect(mockedDb.user.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    name: { contains: 'Bob', mode: 'insensitive' },
                    id: { not: 'user-1' },
                    banned: false,
                },
            })
        );
    });

    it('returns empty if not authenticated', async () => {
        mockUnauthorized();
        expect(await searchUsers('Bob')).toEqual([]);
    });
});

describe('getAllUsers', () => {
    it('returns users excluding banned and current user', async () => {
        mockSession('user-1');
        mockedDb.user.findMany = jest
            .fn()
            .mockResolvedValue([{ id: 'user-2', name: 'Alice', image: null }]);

        const users = await getAllUsers();
        expect(users).toHaveLength(1);
        expect(mockedDb.user.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { id: { not: 'user-1' }, banned: false },
            })
        );
    });

    it('returns empty if not authenticated', async () => {
        mockUnauthorized();
        expect(await getAllUsers()).toEqual([]);
    });
});

describe('getPostLikers', () => {
    it('returns users who liked the post with their reaction', async () => {
        mockSession();
        mockedDb.like.findMany = jest.fn().mockResolvedValue([
            {
                user: { id: 'u2', name: 'Bob', image: null },
                reactionType: 'Like',
            },
        ]);
        const likers = await getPostLikers('p1');
        expect(likers).toEqual([
            { id: 'u2', name: 'Bob', image: null, reactionType: 'Like' },
        ]);
    });
});