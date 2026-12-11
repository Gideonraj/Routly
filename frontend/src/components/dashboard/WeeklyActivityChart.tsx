import { BarChart3, Flame } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState } from "./EmptyState";

export interface WeeklyActivityPoint {
  day: string;
  plannedHours: number;
  completedHours: number;
}

interface WeeklyActivityChartProps {
  weeklyActivity: WeeklyActivityPoint[];
  completedHoursTotal: number;
  plannedHoursTotal: number;
  streakDays: number;
  onOpenPlanner: () => void;
}

export const WeeklyActivityChart = ({
  weeklyActivity,
  completedHoursTotal,
  plannedHoursTotal,
  streakDays,
  onOpenPlanner,
}: WeeklyActivityChartProps) => {
  const hasAnyData = weeklyActivity.some(
    (point) => point.plannedHours > 0 || point.completedHours > 0,
  );

  return (
    <section className="flex h-full flex-col justify-between rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Weekly Learning Activity</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {plannedHoursTotal > 0
              ? `${completedHoursTotal.toFixed(1)}h completed of ${plannedHoursTotal.toFixed(1)}h planned this week`
              : "Daily study hours across the current week"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {streakDays > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
              <Flame className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              {streakDays}d streak
            </span>
          )}
          <div className="hidden items-center gap-3 text-[11px] font-medium text-slate-500 sm:flex">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-brand-primary" />
              Completed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-200" />
              Planned
            </span>
          </div>
        </div>
      </div>

      {hasAnyData ? (
        <div className="mt-6 h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={weeklyActivity}
              margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E7E5E4"
              />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#64748B", fontSize: 12 }}
                dy={6}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#64748B", fontSize: 12 }}
                unit="h"
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: "#F1F5F9" }}
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E2E8F0",
                  borderRadius: "12px",
                  boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
                  fontSize: "12px",
                  color: "#0F172A",
                }}
                formatter={(value: number, name: string) => [
                  `${Number(value).toFixed(1)} hrs`,
                  name === "completedHours" ? "Completed" : "Planned",
                ]}
              />
              <Bar
                dataKey="plannedHours"
                name="plannedHours"
                fill="#E7E5E4"
                radius={[6, 6, 0, 0]}
                maxBarSize={24}
              />
              <Bar
                dataKey="completedHours"
                name="completedHours"
                fill="#B08D57"
                radius={[6, 6, 0, 0]}
                maxBarSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState
          icon={BarChart3}
          title="No weekly study activity yet"
          description="Create a weekly study schedule in the Study Planner to track your daily planned and completed learning hours."
          actionLabel="Set Up Study Planner"
          onAction={onOpenPlanner}
          className="mt-6"
          compact
        />
      )}
    </section>
  );
};

export default WeeklyActivityChart;
