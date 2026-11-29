export const MAX_ENGAGEMENT_COUNT = 9999999;
export const DEMO_COMMENTER_AVATAR = '/demo-commenter.webp';
export const DEMO_COMMENTER_USERNAME = 'sam.rivera';
export function countValue(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(MAX_ENGAGEMENT_COUNT, Math.floor(number))) : 0;
}
export function formatCount(value) {
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(countValue(value));
}
export function engagementCounts(project) {
  return [
    { key: 'likes', label: 'likes', value: countValue(project.likes), visible: Boolean(project.showEngagement && project.showLikeCount !== false) },
    { key: 'commentCount', label: 'comments', value: countValue(project.commentCount), visible: Boolean(project.showEngagement && project.showCommentCount) },
    { key: 'shareCount', label: 'shares', value: countValue(project.shareCount), visible: Boolean(project.showEngagement && project.showShareCount) },
  ];
}
export function commenterUsername(project) {
  return String(project.commentUsername || '').replace(/[^a-zA-Z0-9_.]/g, '').slice(0, 30) || DEMO_COMMENTER_USERNAME;
}
