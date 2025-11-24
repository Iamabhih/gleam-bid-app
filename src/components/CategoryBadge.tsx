import { Badge } from "@/components/ui/badge";
import * as Icons from "lucide-react";
import { Category } from "@/hooks/use-categories";

interface CategoryBadgeProps {
  category: Category;
  variant?: "default" | "secondary" | "outline";
}

export const CategoryBadge = ({ category, variant = "secondary" }: CategoryBadgeProps) => {
  const IconComponent = category.icon && (Icons as any)[category.icon]
    ? (Icons as any)[category.icon]
    : Icons.Tag;

  return (
    <Badge variant={variant} className="gap-1">
      <IconComponent className="h-3 w-3" />
      {category.name}
    </Badge>
  );
};
