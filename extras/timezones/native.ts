/*
 * Lets Timezones reach its own server, where people save their timezone.
 * Equicord allows it in src/main/csp; plain Vencord blocks it unless the plugin asks here.
 */

import { ConnectSrc, CspPolicies } from "@main/csp";

CspPolicies["timezone.creations.works"] = ConnectSrc;
