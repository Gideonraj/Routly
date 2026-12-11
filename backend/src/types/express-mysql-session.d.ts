declare module "express-mysql-session" {
  import type session from "express-session";

  interface MySQLStoreOptions {
    clearExpired?: boolean;
    checkExpirationInterval?: number;
    expiration?: number;
    createDatabaseTable?: boolean;
    schema?: {
      tableName?: string;
      columnNames?: {
        session_id?: string;
        expires?: string;
        data?: string;
      };
    };
  }

  class MySQLStore extends session.Store {
    constructor(options: MySQLStoreOptions, connection?: unknown);
    close(): Promise<void>;
  }

  function MySQLStoreFactory(s: typeof session): typeof MySQLStore;
  export default MySQLStoreFactory;
}
