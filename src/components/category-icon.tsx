import {
  Award,
  Bike,
  Briefcase,
  Bus,
  Car,
  Clock,
  Coins,
  Cookie,
  CupSoda,
  Gift,
  HeartPulse,
  Package,
  PawPrint,
  Plane,
  Plus,
  ShoppingBag,
  TrendingUp,
  Utensils,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  Award,
  Bike,
  Briefcase,
  Bus,
  Car,
  Clock,
  Coins,
  Cookie,
  CupSoda,
  Gift,
  HeartPulse,
  Package,
  PawPrint,
  Plane,
  Plus,
  ShoppingBag,
  TrendingUp,
  Utensils,
  Wallet,
  Wrench,
};

export default function CategoryIcon({
  name,
  className = "h-5 w-5",
}: {
  name: string;
  className?: string;
}) {
  const Icon = icons[name] ?? Package;
  return <Icon className={className} strokeWidth={1.75} aria-hidden="true" />;
}
