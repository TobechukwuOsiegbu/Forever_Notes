import { Check, Palette } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { THEMES } from "@/lib/themes";
import { useTheme } from "@/lib/use-theme";

export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const active = THEMES.find((entry) => entry.id === theme) ?? THEMES[0]!;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 border border-ink/20 px-3 py-1.5 font-mono text-[10px] tracking-widest uppercase text-ink/60 transition-colors hover:border-oxblood hover:text-oxblood focus:outline-none data-[state=open]:border-oxblood data-[state=open]:text-oxblood">
        <Palette className="size-3.5" aria-hidden />
        <span className="hidden sm:inline">{active.name}</span>
        <span className="flex items-center gap-0.5" aria-hidden>
          {active.swatch.map((color) => (
            <span
              key={color}
              className="size-2.5 rounded-full ring-1 ring-ink/15"
              style={{ backgroundColor: color }}
            />
          ))}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-64 rounded-none border-ink/15 bg-sheet p-2 shadow-sheet"
      >
        <DropdownMenuLabel className="px-2 pb-2 font-mono text-[10px] tracking-[0.2em] uppercase text-oxblood/70">
          Notebook theme
        </DropdownMenuLabel>
        {THEMES.map((entry) => {
          const isActive = entry.id === theme;
          return (
            <DropdownMenuItem
              key={entry.id}
              onSelect={() => setTheme(entry.id)}
              className="cursor-pointer gap-3 rounded-none px-2 py-2 focus:bg-ink/5"
            >
              <span className="flex items-center gap-1" aria-hidden>
                {entry.swatch.map((color) => (
                  <span
                    key={color}
                    className="size-3.5 rounded-full ring-1 ring-ink/15"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>
              <span className="flex-1">
                <span className="block font-display text-base italic leading-tight text-ink">
                  {entry.name}
                </span>
                <span className="font-mono text-[9px] tracking-widest uppercase text-ink/40">
                  {entry.hex}
                </span>
              </span>
              {isActive && <Check className="size-3.5 text-oxblood" aria-hidden />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
