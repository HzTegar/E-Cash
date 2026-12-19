export type ActionState = {
  status: "idle" | "error" | "success";
  message: string;
};

export const initialActionState: ActionState = {
  status: "idle",
  message: "",
};

export function fail(message: string): ActionState {
  return { status: "error", message };
}
