/**
 * A small client for the Airtable REST API (see AIRTABLE.md for the base). It has no Astro
 * imports, so the seed script can use it from plain Node too.
 */

export interface AirtableRecord<Fields = Record<string, unknown>> {
  id: string;
  createdTime: string;
  fields: Fields;
}

// Airtable allows 5 requests a second per base, so requests leave at most this often
const MIN_GAP_MS = 220;
// After a 429, Airtable asks clients to wait 30 seconds before trying again
const RATE_LIMIT_WAIT_MS = 30_000;
const MAX_ATTEMPTS = 4;
// Airtable's limit for creating or updating records in one request
const BATCH_SIZE = 10;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function createAirtable(token: string, baseId: string) {
  let nextSlot = 0;

  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      // Reserve the next free slot before waiting, so concurrent calls queue up in order
      const wait = Math.max(0, nextSlot - Date.now());
      nextSlot = Date.now() + wait + MIN_GAP_MS;
      await sleep(wait);

      const response = await fetch(`https://api.airtable.com/v0/${baseId}/${path}`, {
        ...init,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init.headers },
      });
      if (response.ok) return response.json() as Promise<T>;

      const retryable = response.status === 429 || response.status >= 500;
      if (!retryable || attempt === MAX_ATTEMPTS) {
        // Airtable's error bodies name the problem (a missing field, a bad option) without echoing record data
        throw new Error(`Airtable ${init.method ?? "GET"} ${path.split("?")[0]} failed (${response.status}): ${await response.text()}`);
      }
      await sleep(response.status === 429 ? RATE_LIMIT_WAIT_MS : 500 * 2 ** attempt);
    }
  }

  const tablePath = (table: string) => encodeURIComponent(table);

  return {
    /**
     * Every record in a table, following Airtable's pages of 100. `fields` limits the response
     * to those fields, so a public feature can read a table holding personal details without
     * ever receiving them. `filter` is an Airtable formula; only records it's true for come back
     */
    async list<Fields>(
      table: string,
      { fields, filter }: { fields?: string[]; filter?: string } = {},
    ): Promise<AirtableRecord<Fields>[]> {
      const records: AirtableRecord<Fields>[] = [];
      let offset: string | undefined;
      do {
        const query = new URLSearchParams({ pageSize: "100" });
        for (const field of fields ?? []) query.append("fields[]", field);
        if (filter) query.set("filterByFormula", filter);
        if (offset) query.set("offset", offset);
        const page = await request<{ records: AirtableRecord<Fields>[]; offset?: string }>(`${tablePath(table)}?${query}`);
        records.push(...page.records);
        offset = page.offset;
      } while (offset);
      return records;
    },

    /** Creates records, 10 per request, and returns them in the same order */
    async create<Fields>(table: string, fields: Partial<Fields>[]): Promise<AirtableRecord<Fields>[]> {
      const created: AirtableRecord<Fields>[] = [];
      for (let i = 0; i < fields.length; i += BATCH_SIZE) {
        const batch = fields.slice(i, i + BATCH_SIZE).map((f) => ({ fields: f }));
        const result = await request<{ records: AirtableRecord<Fields>[] }>(tablePath(table), {
          method: "POST",
          body: JSON.stringify({ records: batch }),
        });
        created.push(...result.records);
      }
      return created;
    },

    /** Changes only the given fields of one record */
    async update<Fields>(table: string, id: string, fields: Partial<Fields>): Promise<AirtableRecord<Fields>> {
      return request(`${tablePath(table)}/${id}`, { method: "PATCH", body: JSON.stringify({ fields }) });
    },
  };
}

export type Airtable = ReturnType<typeof createAirtable>;
