export type NewsletterSubscriber = {
  id: string;
  email: string;
  subscribedDate: string;
};

export const NEWSLETTER_PER_PAGE = 20;

/** Dev-only demo rows, used when the backend isn't running. */
export const mockSubscribers: NewsletterSubscriber[] = [
  { id: "demo-1", email: "reader@example.com", subscribedDate: "Nov 28, 2026" },
  { id: "demo-2", email: "supporter@example.org", subscribedDate: "Nov 20, 2026" },
];
