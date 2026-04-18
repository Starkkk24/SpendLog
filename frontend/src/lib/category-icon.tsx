import {
  Briefcase,
  Car,
  Film,
  Home,
  Laptop,
  Lightbulb,
  Package,
  Pill,
  ShoppingBag,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "@/types";

const LUCIDE_BY_NAME: Record<string, LucideIcon> = {
  "Food & Dining": UtensilsCrossed,
  Transport: Car,
  Shopping: ShoppingBag,
  Entertainment: Film,
  Health: Pill,
  Utilities: Lightbulb,
  Rent: Home,
  Salary: Briefcase,
  Freelance: Laptop,
  Other: Package,
};

export function CategoryIcon({
  category,
  className = "h-5 w-5",
}: {
  category: Category | null | undefined;
  className?: string;
}) {
  if (!category) {
    return <Package className={className} />;
  }
  const Icon = LUCIDE_BY_NAME[category.name];
  if (Icon) return <Icon className={className} />;
  if (category.icon) {
    return <span className={`inline-flex items-center justify-center ${className}`}>{category.icon}</span>;
  }
  return <Package className={className} />;
}
