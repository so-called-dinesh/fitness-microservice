import Keycloak from 'keycloak-js'

export const keycloakUrl =
  (import.meta.env.VITE_KEYCLOAK_URL as string | undefined) || 'http://localhost:8181'

export const keycloak = new Keycloak({
  url: keycloakUrl,
  realm: 'fitness-app',
  clientId: 'oauth2-pkce-client',
})
