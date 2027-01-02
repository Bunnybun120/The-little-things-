import { describe, expect, it } from "vitest";
import { parseActivityEntries, parseProfileCollection } from "./profile-collections";

describe("profile collections", () => {
  it("keeps legacy pinned notes readable as Board items", () => {
    expect(parseProfileCollection("A favorite quote\nA tiny fact")).toMatchObject([
      { title: "A favorite quote", category: "Little things" },
      { title: "A tiny fact", category: "Little things" },
    ]);
  });

  it("parses Board collection cards with safe image and destination links", () => {
    const items = parseProfileCollection("Uncharted | Games I Like | Story adventure | https://cdn.example/cover.jpg | https://store.example/game");
    expect(items[0]).toMatchObject({
      title: "Uncharted",
      category: "Games I Like",
      description: "Story adventure",
      imageUrl: "https://cdn.example/cover.jpg",
      url: "https://store.example/game",
    });
  });

  it("rejects unsafe image and destination URLs", () => {
    const items = parseProfileCollection("A wish | Books | A good read | javascript:alert(1) | http://example.test/book");
    expect(items[0]?.imageUrl).toBeUndefined();
    expect(items[0]?.url).toBeUndefined();
  });

  it("sorts curated Activity newest first and preserves dated metadata", () => {
    const items = parseActivityEntries(
      "Older update | Gaming | Finished a chapter | https://cdn.example/old.jpg | 2026-12-20\nNewer update | Gaming | Started a new game | https://cdn.example/new.jpg | 2027-01-02",
    );
    expect(items.map(item => item.title)).toEqual(["Newer update", "Older update"]);
    expect(items[0]?.date).toBe("2027-01-02");
    expect(items[0]?.imageUrl).toBe("https://cdn.example/new.jpg");
  });

  it("accepts structured JSON entries without breaking legacy text", () => {
    const items = parseProfileCollection(JSON.stringify([{ id: "game-1", title: "Game", category: "Games I Like", imageUrl: "https://cdn.example/game.jpg" }]));
    expect(items).toMatchObject([{ id: "game-1", title: "Game", category: "Games I Like", imageUrl: "https://cdn.example/game.jpg" }]);
  });
  it("keeps legacy wishlist HTTPS links as destinations, not image URLs", () => {
    const items = parseProfileCollection("Lavender plush | Plushies | The sleepy bunny one | https://shop.example/plush", "Wish");
    expect(items[0]?.imageUrl).toBeUndefined();
    expect(items[0]?.url).toBe("https://shop.example/plush");
  });

  it("keeps a Board tag and Wishlist price and priority metadata", () => {
    const board = parseProfileCollection("Uncharted | Games in Rotation | Story adventure | https://cdn.example/cover.jpg | https://store.example/game | Love it");
    const wish = parseProfileCollection("Lavender plush | Plushies | A soft bunny | https://cdn.example/plush.jpg | https://shop.example/plush | $24 | High", "Wish");
    expect(board[0]?.badge).toBe("Love it");
    expect(wish[0]).toMatchObject({ price: "$24", priority: "High" });
  });

});
