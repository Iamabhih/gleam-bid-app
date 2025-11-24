import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useCategories, Category } from "@/hooks/use-categories";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

interface CategorySelectProps {
  selectedCategories: string[];
  onCategoriesChange: (categoryIds: string[]) => void;
  maxCategories?: number;
}

export const CategorySelect = ({
  selectedCategories,
  onCategoriesChange,
  maxCategories = 3,
}: CategorySelectProps) => {
  const [open, setOpen] = useState(false);
  const { data: categories = [], isLoading } = useCategories();

  const selectedCategoryObjects = categories.filter((cat) =>
    selectedCategories.includes(cat.id)
  );

  const handleSelect = (categoryId: string) => {
    if (selectedCategories.includes(categoryId)) {
      onCategoriesChange(
        selectedCategories.filter((id) => id !== categoryId)
      );
    } else if (selectedCategories.length < maxCategories) {
      onCategoriesChange([...selectedCategories, categoryId]);
    }
  };

  const handleRemove = (categoryId: string) => {
    onCategoriesChange(selectedCategories.filter((id) => id !== categoryId));
  };

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
            disabled={isLoading || selectedCategories.length >= maxCategories}
          >
            <span>
              {selectedCategories.length === 0
                ? "Select categories..."
                : `${selectedCategories.length} selected`}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0">
          <Command>
            <CommandInput placeholder="Search categories..." />
            <CommandEmpty>No category found.</CommandEmpty>
            <CommandGroup className="max-h-64 overflow-auto">
              {categories.map((category) => (
                <CommandItem
                  key={category.id}
                  value={category.name}
                  onSelect={() => handleSelect(category.id)}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      selectedCategories.includes(category.id)
                        ? "opacity-100"
                        : "opacity-0"
                    )}
                  />
                  {category.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>

      {selectedCategoryObjects.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedCategoryObjects.map((category) => (
            <Badge key={category.id} variant="secondary" className="gap-1">
              {category.name}
              <button
                onClick={() => handleRemove(category.id)}
                className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      {selectedCategories.length >= maxCategories && (
        <p className="text-xs text-muted-foreground">
          Maximum {maxCategories} categories allowed
        </p>
      )}
    </div>
  );
};
