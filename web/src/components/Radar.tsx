"use client";

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Legend,
} from "recharts";

export type RadarDatum = {
  metric: string;
  a: number | null;
  b?: number | null;
};

export function PlayerRadar({
  data,
  nameA,
  nameB,
  light = false,
}: {
  data: RadarDatum[];
  nameA: string;
  nameB?: string;
  light?: boolean;
}) {
  return (
    <div className="w-full h-[380px]">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke={light ? "#d4d4d8" : "#3f3f46"} />
          <PolarAngleAxis
            dataKey="metric"
            tick={{ fill: light ? "#52525b" : "#a1a1aa", fontSize: 11 }}
          />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            name={nameA}
            dataKey="a"
            stroke="#34d399"
            fill="#34d399"
            fillOpacity={0.35}
          />
          {nameB ? (
            <Radar
              name={nameB}
              dataKey="b"
              stroke="#818cf8"
              fill="#818cf8"
              fillOpacity={0.3}
            />
          ) : null}
          <Legend wrapperStyle={{ fontSize: 12, color: light ? "#3f3f46" : "#d4d4d8" }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
