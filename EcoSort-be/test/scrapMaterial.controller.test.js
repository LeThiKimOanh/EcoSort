const assert = require("node:assert/strict");
const test = require("node:test");

const pool = require("../src/config/db");
const { createMaterial } = require("../src/controllers/scrapMaterial.controller");

async function submitMaterial(body) {
  const originalConnect = pool.connect;
  const originalQuery = pool.query;
  const statements = [];

  const client = {
    query: async (query, values = []) => {
      statements.push({ query, values });
      if (query.includes("INSERT INTO waste_items")) {
        return { rows: [{ id: 8 }] };
      }
      if (query.includes("INSERT INTO scrap_materials")) {
        return { rows: [{ id: 12 }] };
      }
      return { rows: [] };
    },
    release: () => {},
  };

  pool.connect = async () => client;
  pool.query = async () => ({ rows: [{ id: 12 }] });

  const response = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };

  try {
    await createMaterial({ body }, response);
    return { response, statements };
  } finally {
    pool.connect = originalConnect;
    pool.query = originalQuery;
  }
}

test("creates a regular scrap material when the optional AI label is empty", async () => {
  const { response, statements } = await submitMaterial({
    name: "Vật liệu mới",
    unit: "kg",
    is_ai_supported: "true",
    ai_label: "",
  });

  assert.equal(response.statusCode, 201);
  assert.equal(response.body.success, true);
  assert.equal(
    statements.some(({ query }) => query.includes("INSERT INTO waste_items")),
    false,
  );
  const scrapInsert = statements.find(({ query }) =>
    query.includes("INSERT INTO scrap_materials"),
  );
  assert.equal(scrapInsert.values[2], null);
});

test("keeps the AI link when a label is provided", async () => {
  const { response, statements } = await submitMaterial({
    name: "Chai nhựa",
    category_id: "1",
    unit: "kg",
    is_ai_supported: "true",
    ai_label: "plastic",
  });

  assert.equal(response.statusCode, 201);
  assert.equal(
    statements.some(({ query }) => query.includes("INSERT INTO waste_items")),
    true,
  );
  const scrapInsert = statements.find(({ query }) =>
    query.includes("INSERT INTO scrap_materials"),
  );
  assert.equal(scrapInsert.values[2], 8);
});
