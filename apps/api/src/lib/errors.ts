export class HttpError extends Error { constructor(public status: number, message: string) { super(message); this.name = 'HttpError'; } }
export const badRequest = (m:string) => new HttpError(400,m);
export const forbidden = (m='You do not have permission to perform this action.') => new HttpError(403,m);
export const notFound = (m='The requested record was not found.') => new HttpError(404,m);
export const conflict = (m:string) => new HttpError(409,m);
