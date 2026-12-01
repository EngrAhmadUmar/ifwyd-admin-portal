import { mockPartners, type Partner, type PartnerInput } from "@/lib/partners-data";
import { createCrudApi } from "./crud";

export const partnersApi = createCrudApi<Partner, PartnerInput>({
  scope: "partners",
  path: "/api/admin/partners",
  mock: mockPartners,
  fromInput: (input, id) => ({ ...input, id }),
});
