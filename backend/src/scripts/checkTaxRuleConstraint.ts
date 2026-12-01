
import "dotenv/config";
import { prisma } from "../lib/prisma";

async function checkTaxRuleConstraint() {
  try {
    const result = await prisma.$queryRaw`
      SELECT
        current_database() AS database_name,
        current_schema() AS schema_name,
        n.nspname AS table_schema,
        c.relname AS table_name,
        con.conname AS constraint_name,
        pg_get_constraintdef(con.oid) AS constraint_definition
      FROM pg_constraint con
      JOIN pg_class c ON c.oid = con.conrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relname = 'tax_rules'
        AND con.conname = 'tax_rules_rule_type_check';
    `;

    console.log("Backend database constraint details:");
    console.log(result);
  } catch (error) {
    console.error("Diagnostic error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

checkTaxRuleConstraint();
