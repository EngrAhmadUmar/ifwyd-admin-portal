import {
  Briefcase,
  ChartColumn,
  ClipboardList,
  FileText,
  FolderOpen,
  GraduationCap,
  HandCoins,
  Handshake,
  HeartHandshake,
  Home,
  Image as ImageIcon,
  Mail,
  MailPlus,
  Quote,
  Settings,
  SquarePlus,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
};

export const mainNav: NavItem[] = [
  // Website content
  { label: "All Content", href: "/", icon: Home },
  { label: "New Post", href: "/posts/new", icon: SquarePlus },
  { label: "Media Library", href: "/media", icon: ImageIcon },
  { label: "Classrooms", href: "/classrooms", icon: GraduationCap },
  { label: "Career", href: "/career", icon: Briefcase },
  { label: "Team", href: "/team", icon: Users },
  { label: "Partners", href: "/partners", icon: Handshake },
  { label: "Site Content", href: "/content", icon: FileText },
  { label: "Impact Numbers", href: "/impact", icon: ChartColumn },
  { label: "Stories", href: "/testimonials", icon: Quote },
  { label: "Reports & Policies", href: "/documents", icon: FolderOpen },
  // Inboxes (submissions from the website)
  { label: "Volunteer Applications", href: "/volunteer", icon: HeartHandshake },
  { label: "Registrations", href: "/register", icon: ClipboardList },
  { label: "Contact Messages", href: "/contact", icon: Mail },
  { label: "Newsletter", href: "/newsletter", icon: MailPlus },
  // Configuration
  { label: "Donate Settings", href: "/donate", icon: HandCoins },
  { label: "Settings", href: "/settings", icon: Settings },
];
