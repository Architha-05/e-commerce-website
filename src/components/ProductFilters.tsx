import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

export interface FilterState {
  categories: string[];
  priceRange: [number, number];
  minRating: number;
  inStock: boolean;
}

interface ProductFiltersProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  categories: string[];
  priceRange: [number, number];
}

export const ProductFilters = ({ 
  filters, 
  onFiltersChange, 
  categories, 
  priceRange 
}: ProductFiltersProps) => {
  const updateFilters = (updates: Partial<FilterState>) => {
    onFiltersChange({ ...filters, ...updates });
  };

  const clearFilters = () => {
    onFiltersChange({
      categories: [],
      priceRange: priceRange,
      minRating: 0,
      inStock: false,
    });
  };

  const hasActiveFilters = 
    filters.categories.length > 0 || 
    filters.priceRange[0] !== priceRange[0] || 
    filters.priceRange[1] !== priceRange[1] ||
    filters.minRating > 0 || 
    filters.inStock;

  return (
    <Card className="sticky top-24">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="text-lg">Filters</CardTitle>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="w-4 h-4 mr-1" />
            Clear
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Categories */}
        <div>
          <Label className="text-sm font-medium mb-3 block">Categories</Label>
          <div className="space-y-2">
            {categories.map((category) => (
              <div key={category} className="flex items-center space-x-2">
                <Checkbox
                  id={category}
                  checked={filters.categories.includes(category)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      updateFilters({
                        categories: [...filters.categories, category],
                      });
                    } else {
                      updateFilters({
                        categories: filters.categories.filter((c) => c !== category),
                      });
                    }
                  }}
                />
                <Label
                  htmlFor={category}
                  className="text-sm font-normal cursor-pointer"
                >
                  {category}
                </Label>
              </div>
            ))}
          </div>
        </div>

        {/* Price Range */}
        <div>
          <Label className="text-sm font-medium mb-3 block">
            Price Range: ₹{filters.priceRange[0]} - ₹{filters.priceRange[1]}
          </Label>
          <Slider
            value={filters.priceRange}
            onValueChange={(value) => updateFilters({ priceRange: value as [number, number] })}
            max={priceRange[1]}
            min={priceRange[0]}
            step={10}
            className="mt-2"
          />
        </div>

        {/* Rating */}
        <div>
          <Label className="text-sm font-medium mb-3 block">
            Minimum Rating: {filters.minRating === 0 ? 'Any' : `${filters.minRating}+ stars`}
          </Label>
          <Slider
            value={[filters.minRating]}
            onValueChange={(value) => updateFilters({ minRating: value[0] })}
            max={5}
            min={0}
            step={0.5}
            className="mt-2"
          />
        </div>

        {/* In Stock */}
        <div className="flex items-center space-x-2">
          <Checkbox
            id="inStock"
            checked={filters.inStock}
            onCheckedChange={(checked) => updateFilters({ inStock: !!checked })}
          />
          <Label htmlFor="inStock" className="text-sm font-normal cursor-pointer">
            In stock only
          </Label>
        </div>
      </CardContent>
    </Card>
  );
};