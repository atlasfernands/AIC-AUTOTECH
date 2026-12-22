import {sqliteTable,text,integer,primaryKey} from 'drizzle-orm/sqlite-core'
export const cards=sqliteTable('cards',{owner:text('owner').notNull(),id:text('id').notNull(),rev:integer('rev').notNull(),body:text('body').notNull()},t=>[primaryKey({columns:[t.owner,t.id,t.rev]})])
