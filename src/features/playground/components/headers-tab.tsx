import { useWatch, type Control, type UseFormRegister } from "react-hook-form";
import type { RequestConfig } from "@/domain/request/schema";
import { headerWarnings } from "../header-warnings";
import { KeyValueRows } from "./key-value-rows";

interface HeadersTabProps {
  control: Control<RequestConfig>;
  register: UseFormRegister<RequestConfig>;
}

export function HeadersTab({ control, register }: HeadersTabProps) {
  const [headers, strategy] = useWatch({
    control,
    name: ["headers", "strategy"],
  });

  return (
    <KeyValueRows
      name="headers"
      noun="header"
      control={control}
      register={register}
      warnings={headerWarnings(headers, strategy)}
    />
  );
}
