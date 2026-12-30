"use client";

import Link from "next/link";
import { useState } from "react";
import { consoleRoutes } from "@/lib/routes";
import { Button } from "./Button";
import { DataTable, WIDE } from "./DataTable";
import { Badge } from "./parts";
import type { MapCounts, MapProblem } from "./mapData";

const num = (n: number) => n.toLocaleString("en-IN");
const FIRST = 25;

/** What a check of a file found: how many shapes can be used, and what is wrong, row by row. */
export function MapReport({ counts, problems }: { counts?: MapCounts; problems: MapProblem[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? problems : problems.slice(0, FIRST);
  return (
    <div className="flex flex-col gap-3 text-note">
      {counts && (
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              ["In the file", counts.read],
              ["New or changed", counts.ready],
              ["Same as shown now", counts.same],
              ["Left out", counts.refused],
            ] as const
          ).map(([label, n]) => (
            <div key={label} className="rounded-sm border border-border bg-background p-3">
              <dt className="text-row-meta text-muted-foreground">{label}</dt>
              <dd className="text-panel-title tabular-nums">{num(n)}</dd>
            </div>
          ))}
        </dl>
      )}
      {problems.length === 0 ? (
        counts && <p>No problems found.</p>
      ) : (
        <DataTable
          footer={
            problems.length > shown.length && (
              <Button type="button" size="sm" variant="outline" className="self-start" onClick={() => setAll(true)}>
                Show all {num(problems.length)}
              </Button>
            )
          }
        >
          <thead>
            <tr>
              <th scope="col">Shape</th>
              <th scope="col">What we found</th>
              <th scope="col" className={WIDE}>
                Result
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p, i) => (
              <tr key={i}>
                <td>
                  {p.place ? (
                    <Link className="underline underline-offset-4" href={consoleRoutes.record(p.place)}>
                      {p.label}
                    </Link>
                  ) : (
                    p.label
                  )}
                  {p.row !== null && <span className="block text-row-meta text-muted-foreground">Row {num(p.row)}</span>}
                </td>
                <td>{p.message}</td>
                <td className={WIDE}>{p.refused ? <Badge tone="bad">Left out</Badge> : <Badge tone="warn">Check it</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </div>
  );
}
