"use client";

import dynamic from "next/dynamic";
import { FormSkeleton } from "./Skeleton";

/** The big forms, whose code loads when one is opened: most visits only read. */
export const RecordForm = dynamic(() => import("./RecordForm").then((m) => m.RecordForm), { loading: () => <FormSkeleton /> });
export const BulkAdd = dynamic(() => import("./BulkAdd").then((m) => m.BulkAdd), { loading: () => <FormSkeleton /> });
