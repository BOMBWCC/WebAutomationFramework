export type QueryParameter = string | number | boolean | Date | Buffer | null;
export type QueryParameters = readonly QueryParameter[];

export interface DatabaseAdapter<Result = unknown> {
  connect(): Promise<void>;
  query<T>(sql: string, params?: QueryParameters): Promise<T[]>;
  execute(sql: string, params?: QueryParameters): Promise<Result>;
  close(): Promise<void>;
}
