import { useState } from "react";
import { Filter } from "lucide-react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "./ui/dialog";
import { Label } from "./ui/label";
import { Slider } from "./ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

export interface FilterOptions {
  minPopularity: number;
  maxPopularity: number;
  minYear: number | null;
  maxYear: number | null;
  genres: string[];
}

interface FilterDialogProps {
  filters: FilterOptions;
  onApplyFilters: (filters: FilterOptions) => void;
}

const AVAILABLE_GENRES = [
  "acoustic",
  "afrobeat",
  "alt-rock",
  "alternative",
  "ambient",
  "blues",
  "chill",
  "classical",
  "country",
  "dance",
  "dancehall",
  "deep-house",
  "disco",
  "drum-and-bass",
  "dubstep",
  "edm",
  "electronic",
  "emo",
  "folk",
  "funk",
  "gospel",
  "goth",
  "grunge",
  "guitar",
  "happy",
  "hardcore",
  "hip-hop",
  "house",
  "indie",
  "indie-pop",
  "jazz",
  "k-pop",
  "latin",
  "metal",
  "opera",
  "piano",
  "pop",
  "punk",
  "r-n-b",
  "reggae",
  "reggaeton",
  "rock",
  "rock-n-roll",
  "sad",
  "salsa",
  "samba",
  "soul",
  "spanish",
  "techno",
  "trance",
];

const currentYear = new Date().getFullYear();
const MIN_YEAR = 1950;

export function FilterDialog({ filters, onApplyFilters }: FilterDialogProps) {
  const [open, setOpen] = useState(false);
  const [tempFilters, setTempFilters] = useState<FilterOptions>(filters);

  const handleApply = () => {
    onApplyFilters(tempFilters);
    setOpen(false);
  };

  const handleReset = () => {
    const defaultFilters: FilterOptions = {
      minPopularity: 0,
      maxPopularity: 100,
      minYear: null,
      maxYear: null,
      genres: [],
    };
    setTempFilters(defaultFilters);
    onApplyFilters(defaultFilters);
    setOpen(false);
  };

  const hasActiveFilters = 
    filters.minPopularity > 0 ||
    filters.maxPopularity < 100 ||
    filters.minYear !== null ||
    filters.maxYear !== null ||
    filters.genres.length > 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="hover-elevate active-elevate-2 relative"
          data-testid="button-filters"
        >
          <Filter className="w-5 h-5" />
          {hasActiveFilters && (
            <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full" />
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Filter Recommendations</DialogTitle>
          <DialogDescription>
            Customize song recommendations based on your preferences
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-3">
            <Label>Popularity Range</Label>
            <div className="px-2">
              <Slider
                min={0}
                max={100}
                step={5}
                value={[tempFilters.minPopularity, tempFilters.maxPopularity]}
                onValueChange={([min, max]) =>
                  setTempFilters({ ...tempFilters, minPopularity: min, maxPopularity: max })
                }
                className="py-4"
                data-testid="slider-popularity"
              />
            </div>
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{tempFilters.minPopularity}</span>
              <span>{tempFilters.maxPopularity}</span>
            </div>
          </div>

          <div className="space-y-3">
            <Label>Release Year Range</Label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">From</Label>
                <Select
                  value={tempFilters.minYear?.toString() || ""}
                  onValueChange={(value) =>
                    setTempFilters({
                      ...tempFilters,
                      minYear: value ? parseInt(value) : null,
                    })
                  }
                >
                  <SelectTrigger data-testid="select-min-year">
                    <SelectValue placeholder="Any" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Any</SelectItem>
                    {Array.from({ length: currentYear - MIN_YEAR + 1 }, (_, i) => MIN_YEAR + i)
                      .reverse()
                      .map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">To</Label>
                <Select
                  value={tempFilters.maxYear?.toString() || ""}
                  onValueChange={(value) =>
                    setTempFilters({
                      ...tempFilters,
                      maxYear: value ? parseInt(value) : null,
                    })
                  }
                >
                  <SelectTrigger data-testid="select-max-year">
                    <SelectValue placeholder="Any" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Any</SelectItem>
                    {Array.from({ length: currentYear - MIN_YEAR + 1 }, (_, i) => MIN_YEAR + i)
                      .reverse()
                      .map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <Label>Genre Seed (select up to 5)</Label>
            <Select
              value=""
              onValueChange={(value) => {
                if (tempFilters.genres.length < 5 && !tempFilters.genres.includes(value)) {
                  setTempFilters({
                    ...tempFilters,
                    genres: [...tempFilters.genres, value],
                  });
                }
              }}
            >
              <SelectTrigger data-testid="select-genre">
                <SelectValue placeholder="Add genre..." />
              </SelectTrigger>
              <SelectContent>
                {AVAILABLE_GENRES.filter((g) => !tempFilters.genres.includes(g)).map((genre) => (
                  <SelectItem key={genre} value={genre}>
                    {genre.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {tempFilters.genres.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {tempFilters.genres.map((genre) => (
                  <div
                    key={genre}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-primary/10 text-primary text-sm"
                    data-testid={`genre-chip-${genre}`}
                  >
                    {genre.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")}
                    <button
                      onClick={() =>
                        setTempFilters({
                          ...tempFilters,
                          genres: tempFilters.genres.filter((g) => g !== genre),
                        })
                      }
                      className="hover:bg-primary/20 rounded-full p-0.5"
                      data-testid={`button-remove-genre-${genre}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="flex-row gap-2">
          <Button variant="outline" onClick={handleReset} data-testid="button-reset-filters">
            Reset
          </Button>
          <Button onClick={handleApply} className="flex-1" data-testid="button-apply-filters">
            Apply Filters
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
