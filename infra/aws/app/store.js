// ============================================================
//  אחסון שיחות ב-DynamoDB עם מחיקה אוטומטית (TTL).
//  - המפתח הוא hash של מספר הטלפון (לא המספר עצמו), עם "מלח" מהסודות.
//  - כל רשומה מקבלת expires_at; DynamoDB מוחק אחרי שעבר הזמן. כיוון שהמחיקה של DynamoDB
//    יכולה להתעכב, גם הקריאה מסננת רשומות שפג תוקפן — כך הן לא נראות אפילו לפני שנמחקו.
//  - ההצפנה (CMK) מתבצעת בצד DynamoDB; החיבור עצמו TLS, דרך ה-VPC endpoint.
// ============================================================
import crypto from "node:crypto";
import { DynamoDBClient, PutItemCommand, QueryCommand } from "@aws-sdk/client-dynamodb";

const db = new DynamoDBClient({ region: process.env.AWS_REGION });
const TABLE = process.env.TABLE_NAME;
const TTL_SEC = Number(process.env.MESSAGE_TTL_HOURS || 48) * 3600;
const PEPPER = process.env.META_APP_SECRET || "";

export const keyOf = (tenant, phone) =>
  `${tenant}#${crypto.createHmac("sha256", PEPPER).update(String(phone).replace(/\D/g, "")).digest("hex").slice(0, 32)}`;

export async function saveMessage(tenant, phone, role, text) {
  const now = Math.floor(Date.now() / 1000);
  await db.send(new PutItemCommand({
    TableName: TABLE,
    Item: {
      pk: { S: keyOf(tenant, phone) },
      sk: { S: `msg#${now}#${crypto.randomUUID().slice(0, 8)}` },
      role: { S: role },
      text: { S: String(text).slice(0, 4000) },
      expires_at: { N: String(now + TTL_SEC) }
    }
  }));
}

export async function history(tenant, phone, limit = 20) {
  const now = Math.floor(Date.now() / 1000);
  const r = await db.send(new QueryCommand({
    TableName: TABLE,
    KeyConditionExpression: "pk = :pk AND begins_with(sk, :msg)",
    FilterExpression: "expires_at > :now",
    ExpressionAttributeValues: { ":pk": { S: keyOf(tenant, phone) }, ":msg": { S: "msg#" }, ":now": { N: String(now) } },
    ScanIndexForward: false,
    Limit: limit
  }));
  return (r.Items || []).reverse().map((i) => ({ role: i.role.S, content: i.text.S }));
}
