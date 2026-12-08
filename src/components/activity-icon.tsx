import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowUpToLine,
  Bike,
  BicepsFlexed,
  Bird,
  Cable,
  ChevronsDown,
  Dumbbell,
  Flower2,
  Footprints,
  HandFist,
  Mountain,
  MoveDownRight,
  MoveHorizontal,
  Music,
  Video,
  RulerDimensionLine,
  StretchHorizontal,
  Target,
  Waves,
  Wind,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { activityKind, type ActivityKind } from "@/lib/workouts";

/** One icon per kind, none shared, so entries in a busy day are easy to tell apart. */
export const ICONS: Record<ActivityKind, LucideIcon> = {
  walk: Footprints,
  run: Zap,
  squat: ChevronsDown,
  lateralSquat: MoveHorizontal,
  lunge: MoveDownRight,
  pushup: ArrowDownToLine,
  pullup: ArrowUpToLine,
  situp: Target,
  plank: RulerDimensionLine,
  band: Cable,
  biceps: BicepsFlexed,
  triceps: HandFist,
  raise: Bird,
  shoulder: ArrowUpFromLine,
  lift: Dumbbell,
  yoga: Flower2,
  breathe: Wind,
  stretch: StretchHorizontal,
  cycle: Bike,
  swim: Waves,
  dance: Music,
  climb: Mountain,
  trainer: Video,
  other: Activity,
};

/** The icon for an activity name. Decorative: the name is always shown next to it. */
export function ActivityIcon({ activity, className }: { activity: string; className?: string }) {
  const Icon = ICONS[activityKind(activity)];
  return <Icon aria-hidden="true" strokeWidth={2.25} className={className ?? "size-6"} />;
}
