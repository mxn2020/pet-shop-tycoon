export interface Hit {
  kind: "pet" | "customer" | "den" | "egg" | "slot" | "door";
  id: number;
  x: number;
  y: number;
}
