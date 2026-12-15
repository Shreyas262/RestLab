import { KeyRoundIcon, PencilLineIcon } from "lucide-react";
import { useWatch, type Control, type UseFormRegister } from "react-hook-form";
import type { RequestConfig } from "@/domain/request/schema";
import { COMMON_HEADERS, exampleValueFor } from "../common-headers";
import { headerWarnings } from "../header-warnings";
import type { AddMenuSection } from "./add-row-menu";
import { KeyValueRows } from "./key-value-rows";

interface HeadersTabProps {
  control: Control<RequestConfig>;
  register: UseFormRegister<RequestConfig>;
  onOpenAuth: () => void;
}

export function HeadersTab({ control, register, onOpenAuth }: HeadersTabProps) {
  const [headers, strategy] = useWatch({
    control,
    name: ["headers", "strategy"],
  });
  const examples = new Map(
    headers.flatMap(({ key }, index) => {
      const example = exampleValueFor(key);
      return example === undefined ? [] : [[index, example] as const];
    }),
  );
  const addMenu: readonly AddMenuSection[] = [
    {
      items: [
        {
          kind: "row",
          label: "Custom header",
          icon: PencilLineIcon,
          row: { key: "", value: "" },
          focus: "key",
        },
      ],
    },
    {
      label: "Common headers",
      items: COMMON_HEADERS.map((header) => ({
        kind: "row",
        label: header.name,
        description: header.description,
        monospace: true,
        row: { key: header.name, value: "value" in header ? header.value : "" },
        focus: "value",
      })),
    },
    {
      items: [
        {
          kind: "action",
          label: "Authorization: use the Auth tab",
          icon: KeyRoundIcon,
          onSelect: onOpenAuth,
        },
      ],
    },
  ];

  return (
    <KeyValueRows
      name="headers"
      noun="header"
      control={control}
      register={register}
      warnings={headerWarnings(headers, strategy)}
      valuePlaceholders={examples}
      addMenu={addMenu}
    />
  );
}
