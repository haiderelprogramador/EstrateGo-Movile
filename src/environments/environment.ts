/**
 * Entorno por defecto (ng serve, ng build, ng test, y la app Android que sale
 * de `npm run build`): el backend desplegado en Render. Si la primera
 * petición tarda cerca de un minuto, el servicio estaba dormido y está
 * arrancando. Para el backend local: `ng serve --configuration local`, que
 * reemplaza este archivo por `environment.local.ts`.
 */
export const environment = {
  apiBaseUrl: 'https://estratego-backend.onrender.com/api',
};
