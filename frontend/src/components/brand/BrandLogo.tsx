import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "full" | "icon";
  size?: "sm" | "md" | "lg";
  theme?: "light" | "dark";
  subtitle?: string;
  className?: string;
}

const ICON_SIZES = {
  sm: "h-7 w-7",
  md: "h-8 w-8",
  lg: "h-9 w-9",
};

const TEXT_SIZES = {
  sm: "text-[15px]",
  md: "text-[17px]",
  lg: "text-lg",
};

export const BrandLogoMark = ({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={cn("shrink-0", className)}
  >
    <rect
      width="32"
      height="32"
      rx="8"
      fill={inverted ? "var(--brand-primary, #B08D57)" : "var(--brand-charcoal, #18181B)"}
    />
    <path
      d="M10 23V12.5C10 10.567 11.567 9 13.5 9H19.5"
      stroke={inverted ? "#18181B" : "#D6B77A"}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M17.5 17.5H13.5C11.567 17.5 10 19.067 10 21"
      stroke={inverted ? "#52525B" : "#B08D57"}
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M16.5 15.5L22.5 9.5M22.5 9.5H17.75M22.5 9.5V14.25"
      stroke={inverted ? "#18181B" : "#FAF9F6"}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="10" cy="23" r="1.75" fill={inverted ? "#FAF9F6" : "#D6B77A"} />
  </svg>
);

export const BrandLogo = ({
  variant = "full",
  size = "md",
  theme = "light",
  subtitle,
  className,
}: BrandLogoProps) => {
  const isDark = theme === "dark";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandLogoMark className={ICON_SIZES[size]} inverted={isDark} />
      {variant === "full" && (
        <span className="flex flex-col leading-tight text-left">
          <span
            className={cn(
              "font-display font-bold tracking-tight",
              isDark ? "text-white" : "text-brand-text",
              TEXT_SIZES[size],
            )}
          >
            CareerPath{" "}
            <span className={isDark ? "text-brand-gold-soft" : "text-brand-primary"}>AI</span>
          </span>
          {subtitle && (
            <span
              className={cn(
                "text-[11px] font-medium",
                isDark ? "text-zinc-400" : "text-brand-muted",
              )}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
};

export default BrandLogo;
