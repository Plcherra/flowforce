import type { FormFieldType } from "@/types/forms";

export const CAFE_STARTER_PACK = "cafe";

export const CAFE_STARTER_KEYS = [
  "opening",
  "closing",
  "fridgeTemps",
  "cleaning",
  "delivery",
  "waste",
] as const;

export type CafeStarterKey = (typeof CAFE_STARTER_KEYS)[number];

/** @deprecated use CafeStarterKey */
export type CafeListKey = CafeStarterKey;

export const CAFE_BARISTA_ROLE_NAME = "Barista";

export const CAFE_LIST_KEYS = CAFE_STARTER_KEYS;

export type CafeStarterFieldSpec = {
  fieldType: FormFieldType;
};

export type CafeStarterSpec = {
  key: CafeStarterKey;
  recordKind: "list" | "form";
  showAt: string;
  dueTime: string;
  completeBy: string;
  fields: readonly CafeStarterFieldSpec[];
};

export const CAFE_STARTER_SPECS: readonly CafeStarterSpec[] = [
  {
    key: "opening",
    recordKind: "list",
    showAt: "05:30",
    dueTime: "07:00",
    completeBy: "09:00",
    fields: Array.from({ length: 5 }, () => ({ fieldType: "yes_no" })),
  },
  {
    key: "closing",
    recordKind: "list",
    showAt: "16:00",
    dueTime: "21:00",
    completeBy: "21:30",
    fields: Array.from({ length: 5 }, () => ({ fieldType: "yes_no" })),
  },
  {
    key: "fridgeTemps",
    recordKind: "form",
    showAt: "06:00",
    dueTime: "10:00",
    completeBy: "11:00",
    fields: [
      { fieldType: "number" },
      { fieldType: "number" },
      { fieldType: "number" },
      { fieldType: "number" },
    ],
  },
  {
    key: "cleaning",
    recordKind: "list",
    showAt: "14:00",
    dueTime: "16:00",
    completeBy: "17:00",
    fields: Array.from({ length: 4 }, () => ({ fieldType: "yes_no" })),
  },
  {
    key: "delivery",
    recordKind: "form",
    showAt: "07:00",
    dueTime: "11:00",
    completeBy: "12:00",
    fields: [
      { fieldType: "yes_no" },
      { fieldType: "text" },
      { fieldType: "yes_no" },
    ],
  },
  {
    key: "waste",
    recordKind: "form",
    showAt: "15:00",
    dueTime: "20:00",
    completeBy: "21:00",
    fields: [{ fieldType: "number" }, { fieldType: "text" }],
  },
];

/** @deprecated use CAFE_STARTER_SPECS */
export const CAFE_LIST_SPECS = CAFE_STARTER_SPECS.map((spec) => ({
  key: spec.key,
  showAt: spec.showAt,
  dueTime: spec.dueTime,
  completeBy: spec.completeBy,
  itemCount: spec.fields.length,
}));