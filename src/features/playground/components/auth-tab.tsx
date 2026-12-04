import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useId, useState, type ComponentProps } from "react";
import {
  useController,
  useWatch,
  type Control,
  type FieldError,
  type UseFormClearErrors,
} from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  checkAuth,
  credentialOf,
  emptyAuth,
  isSetByHand,
  type AuthField,
  type Credential,
} from "@/domain/request/auth";
import {
  API_KEY_PLACEMENTS,
  AUTH_TYPES,
  type ApiKeyPlacement,
  type AuthType,
  type RequestAuth,
  type RequestConfig,
} from "@/domain/request/schema";
import { headerWarnings } from "../header-warnings";

const TYPE_LABELS: Readonly<Record<AuthType, string>> = {
  none: "No authentication",
  bearer: "Bearer token",
  basic: "Basic",
  apiKey: "API key",
};

const PLACEMENT_LABELS: Readonly<Record<ApiKeyPlacement, string>> = {
  header: "Header",
  query: "Query parameter",
};

interface AuthTabProps {
  control: Control<RequestConfig>;
  clearErrors: UseFormClearErrors<RequestConfig>;
}

/**
 * One form field holds all settings. With a field for each input, React Hook
 * Form would keep the inputs of other types, and their secrets with them.
 */
export function AuthTab({ control, clearErrors }: AuthTabProps) {
  const id = useId();
  const { field, fieldState } = useController({ control, name: "auth" });
  const auth = field.value;
  // The controller's own type only knows an error for the field as a whole.
  const errors = fieldState.error as
    Partial<Record<AuthField, FieldError>> | undefined;
  const inputId = (name: AuthField) => `${id}-${name}`;

  function change(next: RequestAuth) {
    field.onChange(next);
  }

  function changeType(type: AuthType) {
    change(emptyAuth(type));
    // The new fields are empty because nobody has filled them in yet.
    clearErrors("auth");
  }

  const inputProps = (name: AuthField) => ({
    id: inputId(name),
    error: errors?.[name]?.message,
    onBlur: field.onBlur,
  });

  return (
    <div
      className="flex flex-col gap-3"
      // After a refused Send, the form focuses the field, which here is the input with the problem.
      ref={() =>
        field.ref({
          focus: () => {
            const problem = checkAuth(auth)[0];
            if (problem) {
              document.getElementById(inputId(problem.field))?.focus();
            }
          },
        })
      }
    >
      <div>
        <Label htmlFor={`${id}-type`} className="sr-only">
          Authentication type
        </Label>
        <NativeSelect
          id={`${id}-type`}
          value={auth.type}
          onChange={(event) => {
            const type = AUTH_TYPES.find(
              (known) => known === event.target.value,
            );
            if (type) changeType(type);
          }}
        >
          {AUTH_TYPES.map((type) => (
            <NativeSelectOption key={type} value={type}>
              {TYPE_LABELS[type]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {auth.type === "none" && (
        <p className="text-muted-foreground">
          Choose a type to send a token, a password, or an API key.
        </p>
      )}

      {auth.type === "bearer" && (
        <SecretField
          key="token"
          label="Token"
          value={auth.token}
          onValueChange={(token) => change({ ...auth, token })}
          {...inputProps("token")}
        />
      )}

      {auth.type === "basic" && (
        <>
          <TextField
            label="User name"
            value={auth.username}
            onValueChange={(username) => change({ ...auth, username })}
            {...inputProps("username")}
          />
          <SecretField
            key="password"
            label="Password"
            value={auth.password}
            onValueChange={(password) => change({ ...auth, password })}
            {...inputProps("password")}
          />
        </>
      )}

      {auth.type === "apiKey" && (
        <>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-placement`}>Send in</Label>
            <NativeSelect
              id={`${id}-placement`}
              value={auth.placement}
              onChange={(event) => {
                const placement = API_KEY_PLACEMENTS.find(
                  (known) => known === event.target.value,
                );
                if (placement) change({ ...auth, placement });
              }}
            >
              {API_KEY_PLACEMENTS.map((placement) => (
                <NativeSelectOption key={placement} value={placement}>
                  {PLACEMENT_LABELS[placement]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <TextField
            label={
              auth.placement === "header" ? "Header name" : "Parameter name"
            }
            placeholder={auth.placement === "header" ? "X-API-Key" : "api_key"}
            value={auth.name}
            onValueChange={(name) => change({ ...auth, name })}
            {...inputProps("name")}
          />
          <SecretField
            key="value"
            label="Key"
            value={auth.value}
            onValueChange={(value) => change({ ...auth, value })}
            {...inputProps("value")}
          />
        </>
      )}

      <CredentialNote control={control} credential={credentialOf(auth)} />
    </div>
  );
}

interface TextFieldProps extends Omit<
  ComponentProps<typeof Input>,
  "value" | "onChange"
> {
  id: string;
  label: string;
  value: string;
  error: string | undefined;
  onValueChange: (value: string) => void;
}

function TextField({
  id,
  label,
  error,
  onValueChange,
  children,
  ...props
}: TextFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          autoComplete="off"
          spellCheck={false}
          className="font-mono"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => onValueChange(event.target.value)}
          {...props}
        />
        {children}
      </div>
      {error && (
        <p id={errorId} className="text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function SecretField(props: TextFieldProps) {
  const [shown, setShown] = useState(false);
  const name = `Show ${props.label.toLowerCase()}`;
  const Icon = shown ? EyeOffIcon : EyeIcon;

  return (
    <TextField
      type={shown ? "text" : "password"}
      // "off" would not stop a browser from filling in a saved passphrase.
      autoComplete="new-password"
      {...props}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={name}
        aria-pressed={shown}
        title={shown ? `Hide ${props.label.toLowerCase()}` : name}
        onClick={() => setShown(!shown)}
      >
        <Icon aria-hidden="true" />
      </Button>
    </TextField>
  );
}

interface CredentialNoteProps {
  control: Control<RequestConfig>;
  credential: Credential | null;
}

/** Says where the credential goes, or why it will not be sent. */
function CredentialNote({ control, credential }: CredentialNoteProps) {
  const [url, params, headers, strategy] = useWatch({
    control,
    name: ["url", "params", "headers", "strategy"],
  });
  if (credential === null || credential.name === "") return null;

  const { placement, name, value } = credential;
  const warning = isSetByHand(credential, { url, params, headers })
    ? placement === "header"
      ? `The Headers tab has its own "${name}" header, which is sent instead.`
      : `The URL or the Params tab already has "${name}", which is sent instead.`
    : placement === "header"
      ? // With all rows, because a Connection header can name others to drop.
        headerWarnings(
          [...headers, { key: name, value, enabled: true }],
          strategy,
        ).get(headers.length)
      : undefined;

  return (
    <div aria-live="polite">
      {warning === undefined ? (
        <p className="text-xs text-muted-foreground">
          Sent in the{" "}
          <code className="font-mono wrap-anywhere text-foreground">
            {name}
          </code>{" "}
          {placement === "header" ? "header" : "parameter of the URL"}.
        </p>
      ) : (
        <p className="wrap-anywhere text-muted-foreground">
          <span className="font-medium">Warning:</span> {warning}
        </p>
      )}
    </div>
  );
}
