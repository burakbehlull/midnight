/**
 * Parse user from mention or ID
 * @param {string} input - User mention or ID
 * @param {Guild} guild - Discord guild object
 * @returns {Promise<GuildMember|User|null>} GuildMember if in guild, User otherwise, or null if not found
 */
export async function parseUser(input, guild) {
  if (!input || !guild) return null;

  // Strip whitespace and invisible Unicode/bidi characters (e.g. when copying IDs)
  const cleaned = String(input)
    .trim()
    .replace(/[\u200B-\u200D\uFEFF\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '');

  // Extract ID from mention (<@123...> or <@!123...>) or raw Discord ID (17-20 digits)
  const mentionMatch = cleaned.match(/^<@!?(\d{17,20})>$/);
  const userId = mentionMatch ? mentionMatch[1] : cleaned;

  if (!/^\d{17,20}$/.test(userId)) {
    return null;
  }

  try {
    // Try to fetch member from guild first
    const member = await guild.members.fetch(userId).catch(() => null);
    if (member) return member;

    // If not in guild, try to fetch user from Discord API
    const user = await guild.client.users.fetch(userId).catch(() => null);
    return user;
  } catch (error) {
    console.error('Error parsing user:', error);
    return null;
  }
}

/**
 * Parse multiple users from mentions or IDs
 * @param {Array<string>} inputs - Array of user mentions or IDs
 * @param {Guild} guild - Discord guild object
 * @returns {Promise<Array<User>>} Array of user objects (skips invalid)
 */
export async function parseUsers(inputs, guild) {
  if (!inputs || !Array.isArray(inputs)) return [];

  const users = [];
  for (const input of inputs) {
    const user = await parseUser(input, guild);
    if (user) users.push(user);
  }
  return users;
}
