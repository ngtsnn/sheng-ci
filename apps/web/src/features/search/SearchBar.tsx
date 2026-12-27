import * as React from "react";
import { useTranslation } from "react-i18next";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  onSubmit?: (value: string) => void;
  onArrowDown?: () => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  className?: string;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return false;
}

export function SearchBar({
  value,
  onChange,
  onClear,
  onSubmit,
  onArrowDown,
  inputRef: externalRef,
  className,
}: SearchBarProps) {
  const { t } = useTranslation();
  const internalRef = React.useRef<HTMLInputElement | null>(null);
  const resolvedRef = externalRef ?? internalRef;

  React.useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isEditableElement(event.target)
      ) {
        return;
      }
      event.preventDefault();
      resolvedRef.current?.focus();
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [resolvedRef]);

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit?.(value);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (value.length > 0) {
        event.preventDefault();
        onClear();
      } else {
        resolvedRef.current?.blur();
      }
    } else if (event.key === "ArrowDown" && onArrowDown) {
      event.preventDefault();
      onArrowDown();
    }
  };

  return (
    <form
      role="search"
      aria-label={t("common.search")}
      onSubmit={handleFormSubmit}
      className={cn("relative flex items-center", className)}
    >
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 h-5 w-5 text-[var(--sc-muted)]"
      />
      <Input
        id="dictionary-search-input"
        name="q"
        ref={resolvedRef}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleInputKeyDown}
        placeholder={t("search.placeholder")}
        aria-label={t("search.placeholder")}
        className={cn(
          "min-h-[48px] rounded-xl pl-11 text-base [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden",
          value.length > 0 ? "pr-12" : "pr-3.5 sm:pr-12",
        )}
      />
      {value.length > 0 ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => {
            onClear();
            resolvedRef.current?.focus();
          }}
          aria-label={t("search.clearLabel")}
          className="absolute right-1 text-[var(--sc-muted)] hover:text-[var(--sc-fg)]"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </Button>
      ) : (
        <kbd
          aria-hidden="true"
          title={t("search.shortcutHint")}
          className="pointer-events-none absolute right-3.5 hidden h-6 min-w-6 items-center justify-center rounded border border-[var(--sc-border)] bg-[var(--sc-bg-secondary)] px-1.5 font-sans text-xs font-medium text-[var(--sc-muted)] sm:inline-flex"
        >
          /
        </kbd>
      )}
    </form>
  );
}
