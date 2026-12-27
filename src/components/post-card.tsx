"use client";

import React from "react";
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Music2Icon } from "lucide-react";
import { ReactionIcon, REACTION_COLORS, REACTION_PASTEL_COLORS, REACTION_ORDER, type ReactionType, isReactionType } from "@/components/reaction-icons";
import { displayProfession } from "@/lib/user-display";
import { cn } from "@/lib/utils";

export const REACTIONS: { label: ReactionType; color: string }[] = REACTION_ORDER.map((label) => ({ label, color: REACTION_COLORS[label] }));

export function getInitials(name: string | null | undefined): string {
  if (!name) return "U";
  const initials = name.split(/\s+/).filter(Boolean).map((n) => n[0]).join("").toUpperCase();
  return initials.slice(0, 2) || "U";
}

export function formatRelativeDate(date: Date | string): string {
  const now = new Date();
  const postDate = new Date(date);
  const diffMs = now.getTime() - postDate.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return postDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: postDate.getFullYear() !== now.getFullYear() ? "numeric" : undefined });
}

export function formatFullDate(date: Date | string): string {
  const postDate = new Date(date);
  return postDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function postHasMedia(post: { image?: string | null; images?: string[]; video?: string | null; videos?: string[]; audio?: string | null; audios?: string[] }): boolean {
  return !!(post.image || (post.images && post.images.length > 0) || post.video || (post.videos && post.videos.length > 0) || post.audio || (post.audios && post.audios.length > 0));
}

export function renderPostContent(content: string): React.ReactNode[] {
  const parts = content.split(/(https?:\/\/[^\s]+|@[\w.-]+|#[\w.-]+)/g);
  return parts.map((part, idx) => {
    if (/^https?:\/\//i.test(part)) return <a key={idx} href={part} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline break-all">{part}</a>;
    if (part.startsWith("@") && part.length > 1) return <span key={idx} className="text-blue-600 font-medium">{part}</span>;
    if (part.startsWith("#") && part.length > 1) return <span key={idx} className="text-blue-600 font-medium">{part}</span>;
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

interface PostCardProps {
  children: React.ReactNode;
  isUnread?: boolean;
}

export function PostCard({ children, isUnread = false }: PostCardProps) {
  return (
      <Card
          className={cn(
              "relative overflow-hidden border bg-white dark:bg-gray-950 rounded-xl shadow-sm hover:shadow-md transition-shadow",
              isUnread
                  ? "border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/10"
                  : "border-gray-200 dark:border-gray-800"
          )}
      >
        {isUnread && (
            <>
              <span aria-hidden className="absolute left-0 top-0 bottom-0 w-1 bg-blue-600" />
              <span
                  aria-label="Unread post"
                  className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 rounded-full bg-blue-600 text-white text-[10px] font-semibold px-2 py-0.5 shadow-sm"
              >
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-white" />
            New
          </span>
            </>
        )}
        {children}
      </Card>
  );
}

interface PostContextBarUser { id: string; name: string | null; image: string | null; }
interface PostContextBarProps { users: PostContextBarUser[]; likeCount: number; commentCount: number; }
export function PostContextBar({ users, likeCount, commentCount }: PostContextBarProps) {
  if (!users || users.length === 0) return null;
  const names = users.slice(0, 2).map((u) => u.name || "Someone");
  const label = names.length === 1
      ? `${names[0]} is active on this post`
      : `${names.join(" and ")} are active on this post`;
  return (
      <div className="flex items-center gap-2 px-3 sm:px-4 py-1.5">
        <div className="flex items-center -space-x-2">
          {users.slice(0, 3).map((u) => (
              <Avatar key={u.id} className="h-5 w-5 border-2 border-white dark:border-gray-950">
                <AvatarImage src={u.image || undefined} alt={u.name || ""} />
                <AvatarFallback className="text-[9px] bg-gray-300 dark:bg-gray-700">{getInitials(u.name)}</AvatarFallback>
              </Avatar>
          ))}
        </div>
        <span className="text-xs text-gray-500 dark:text-gray-400 truncate">
        {label}
          {(likeCount > 0 || commentCount > 0) &&
              ` · ${likeCount} reaction${likeCount !== 1 ? "s" : ""}, ${commentCount} comment${commentCount !== 1 ? "s" : ""}`}
      </span>
      </div>
  );
}

interface PostHeaderProps {
  userName: string | null;
  userImage: string | null;
  userProfession?: string | null;
  userProfessionOther?: string | null;
  createdAt: Date | string;
  actions?: React.ReactNode;
}

export function PostHeader({
                             userName,
                             userImage,
                             userProfession,
                             userProfessionOther,
                             createdAt,
                             actions,
                           }: PostHeaderProps) {
  const professionLabel =
      displayProfession({ profession: userProfession, professionOther: userProfessionOther }) ??
      "Community Member";

  return (
      <div className="px-3 sm:px-4 py-3 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="h-11 w-11 border border-gray-200 dark:border-gray-700">
            <AvatarImage src={userImage || undefined} alt={userName || ""} />
            <AvatarFallback className="bg-blue-700 text-white text-sm font-semibold">
              {getInitials(userName)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-sm text-gray-900 dark:text-gray-100 truncate">
                {userName || "Anonymous"}
              </p>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{professionLabel}</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">{formatRelativeDate(createdAt)}</p>
          </div>
        </div>
        {actions}
      </div>
  );
}

interface PostTextContentProps { content: string; customRender?: React.ReactNode; }
const SEE_MORE_THRESHOLD = 280;
export function PostTextContent({ content, customRender }: PostTextContentProps) {
  const [expanded, setExpanded] = React.useState(false);
  const isLong = content.length > SEE_MORE_THRESHOLD;
  if (customRender) return <div className="px-3 sm:px-4 py-3">{customRender}</div>;
  const truncatedLength = Math.max(SEE_MORE_THRESHOLD - 1, 0);
  const displayText = !expanded && isLong ? `${content.slice(0, truncatedLength)}…` : content;
  return <div className="px-3 sm:px-4 py-3"><p className="text-base text-gray-800 dark:text-gray-200 whitespace-pre-wrap leading-relaxed">{renderPostContent(displayText)}</p>{isLong && <button onClick={() => setExpanded((prev) => !prev)} className="notranslate text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 font-medium text-sm mt-1" translate="no">{expanded ? "See less" : "See more"}</button>}</div>;
}

interface PostTagsProps { tags?: string[]; }
export function PostTags({ tags }: PostTagsProps) { if (!tags || tags.length === 0) return null; return <div className="px-3 sm:px-4 pb-2 flex flex-wrap gap-1.5">{tags.map((tag) => <span key={tag} className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 text-xs font-medium">#{tag}</span>)}</div>; }

interface PostMediaContentProps {
  image?: string | null;
  images?: string[];
  video?: string | null;
  videos?: string[];
  audio?: string | null;
  audios?: string[];
  onImageClick?: (index: number) => void;
}
export function PostMediaContent({ image, images, video, videos, audio, audios, onImageClick }: PostMediaContentProps) {
  const allImages = [...(image ? [image] : []), ...(images || [])];
  const allVideos = [...(video ? [video] : []), ...(videos || [])];
  const allAudios = Array.from(new Set([...(audio ? [audio] : []), ...(audios || [])]));
  const visibleImages = allImages.slice(0, 4);
  const extraImages = allImages.length - visibleImages.length;

  return (
    <div className="space-y-1.5 border-y border-gray-100 dark:border-gray-800">
      {visibleImages.length > 0 && (
        <div className={cn("grid gap-1 overflow-hidden", visibleImages.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
          {visibleImages.map((src, index) => {
            const isLead = visibleImages.length >= 3 && index === 0;
            const isLastVisible = index === visibleImages.length - 1;
            return (
              <button
                key={`image-${index}`}
                type="button"
                onClick={() => onImageClick?.(index)}
                className={cn(
                  "relative min-w-0 overflow-hidden bg-gray-100 dark:bg-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500",
                  visibleImages.length === 1 ? "max-h-[520px]" : "h-[190px] sm:h-[230px]",
                  isLead && (visibleImages.length === 4 ? "row-span-3 h-full min-h-[360px] sm:min-h-[540px]" : "row-span-2 h-full min-h-[260px] sm:min-h-[360px]"),
                )}
                aria-label={`View image ${index + 1}`}
              >
                <Image
                  src={src}
                  alt={`Post image ${index + 1}`}
                  width={900}
                  height={700}
                  className="h-full w-full object-cover"
                  unoptimized
                />
                {isLastVisible && extraImages > 0 && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-3xl font-semibold text-white">
                    +{extraImages}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
      {allVideos.length > 0 && (
        <div className={cn("grid gap-1", allVideos.length > 1 ? "sm:grid-cols-2" : "grid-cols-1")}>
          {allVideos.map((src, index) => (
            <video key={`video-${index}`} src={src} controls preload="metadata" playsInline className="h-auto max-h-[480px] w-full bg-black object-contain" />
          ))}
        </div>
      )}
      {allAudios.length > 0 && (
        <div className="space-y-2 p-3">
          {allAudios.map((src, index) => (
            <div key={`audio-${index}`} className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" aria-hidden="true">
                <Music2Icon className="h-4 w-4" />
              </span>
              <audio src={src} controls preload="metadata" className="h-9 min-w-0 flex-1" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function getReactionColor(label: string): string { return isReactionType(label) ? REACTION_COLORS[label] : REACTION_COLORS.Like; }
export function getReactionEmoji(label: string): React.JSX.Element { return isReactionType(label) ? <ReactionIcon type={label} size={14} /> : <span className="text-sm">👍</span>; }
export function getReactionBg(_label?: string): string {
  void _label;
  return "";
}

interface ReactionUser { userId: string; reactionType: string; userName?: string | null; }
interface PostEngagementSummaryProps { likeCount: number; commentCount: number; shareCount?: number; reactionTypes?: string[]; reactionUsers?: ReactionUser[]; onLikeCountClick?: () => void; onCommentCountClick?: () => void; }
export function PostEngagementSummary({
  likeCount,
  commentCount,
  shareCount = 0,
  reactionTypes,
  reactionUsers,
  onLikeCountClick,
  onCommentCountClick,
}: PostEngagementSummaryProps) {
  if (likeCount === 0 && commentCount === 0 && shareCount === 0) return null;

  const counts = new Map<string, number>();
  for (const reaction of reactionTypes || []) {
    counts.set(reaction, (counts.get(reaction) || 0) + 1);
  }
  const topReactions = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([label]) => label);
  const firstReactor = reactionUsers?.find((user) => user.userName)?.userName;
  const reactionLabel = firstReactor
    ? likeCount === 1
      ? firstReactor
      : `${firstReactor} and ${likeCount - 1} other${likeCount === 2 ? "" : "s"}`
    : String(likeCount);

  return (
    <div className="flex min-h-11 items-center justify-between gap-3 px-3 sm:px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
      <div className="flex min-w-0 items-center">
        {likeCount > 0 && (
          <button
            onClick={onLikeCountClick}
            className="flex min-w-0 items-center gap-2 text-left transition-colors hover:text-blue-600 dark:hover:text-blue-400"
            type="button"
            aria-label={`${likeCount} ${likeCount === 1 ? "reaction" : "reactions"}`}
          >
            <span className="truncate font-medium">{reactionLabel}</span>
          </button>
        )}
      </div>
      <div className="ml-auto flex min-w-0 shrink-0 items-center gap-3 whitespace-nowrap text-xs sm:text-sm">
        {commentCount > 0 && (
          <button
            onClick={onCommentCountClick}
            className="transition-colors hover:text-blue-600 hover:underline dark:hover:text-blue-400"
            type="button"
          >
            {commentCount} comment{commentCount !== 1 ? "s" : ""}
          </button>
        )}
        {shareCount > 0 && (
          <span className="flex items-center gap-1">
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
              <polyline points="16 6 12 2 8 6" />
              <line x1="12" x2="12" y1="2" y2="15" />
            </svg>
            {shareCount} repost{shareCount !== 1 ? "s" : ""}
          </span>
        )}
        {likeCount > 0 && (
          <button
            onClick={onLikeCountClick}
            type="button"
            aria-label={`View ${likeCount} reactions`}
            title="View reactions"
            className="flex shrink-0 items-center -space-x-2 rounded-full px-0.5 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            {(topReactions.length ? topReactions : ["Like"]).map((label, index) => (
              <span
                key={`${label}-${index}`}
                className="relative inline-flex h-5 w-5 items-center justify-center rounded-full"
                style={{ zIndex: 3 - index }}
              >
                <ReactionIcon
                  type={(isReactionType(label) ? label : "Like") as ReactionType}
                  size={14}
                  style={{ backgroundColor: REACTION_PASTEL_COLORS[isReactionType(label) ? label : "Like"], borderRadius: "9999px", padding: "1px" }}
                />
              </span>
            ))}
          </button>
        )}
      </div>
    </div>
  );
}

interface CommentReactionSummaryProps { reactionTypes: string[]; count: number; }
export function CommentReactionSummary({ reactionTypes, count }: CommentReactionSummaryProps) { if (count === 0) return null; const counts = new Map<string, number>(); for (const rt of reactionTypes) counts.set(rt, (counts.get(rt) || 0) + 1); const topReactions = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([label]) => label); return <span className="inline-flex items-center gap-0.5 ml-1"><span className="flex items-center -space-x-1">{(topReactions.length > 0 ? topReactions : ["Like"]).map((label, idx) => { const type = isReactionType(label) ? label : "Like"; return <span key={`${label}-${idx}`} className="relative inline-flex h-[18px] w-[18px] items-center justify-center rounded-full" style={{ zIndex: 3 - idx, backgroundColor: REACTION_PASTEL_COLORS[type] }}><ReactionIcon type={type} size={13} /></span>; })}</span><span className="text-xs text-gray-500 dark:text-gray-400 ml-0.5">{count}</span></span>; }
interface PostActionBarProps { children: React.ReactNode; }
export function PostActionBar({ children }: PostActionBarProps) { return <div className="border-t border-gray-100 dark:border-gray-800 px-2 sm:px-3 py-1.5"><div className="flex w-full items-center justify-between gap-2">{children}</div></div>; }
interface PostCommentsSectionProps { children: React.ReactNode; }
export function PostCommentsSection({ children }: PostCommentsSectionProps) { return <div className="border-t border-gray-100 dark:border-gray-800 px-2 sm:px-4 py-3 space-y-3">{children}</div>; }