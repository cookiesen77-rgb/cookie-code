import { makeSecretProviderDefinitionRegistry } from "@cookie-code/secret-provider-core/shared/definition";
import * as OnePassword from "@cookie-code/secret-provider-onepassword/shared/definition";

export const builtInSecretProviderDefinitions = makeSecretProviderDefinitionRegistry([
  OnePassword.definition,
]);
