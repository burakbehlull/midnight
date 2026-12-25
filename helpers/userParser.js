/**
 * Parse user from mention or ID
 * @param {string} input - User mention or ID
 * @param {Guild} guild - Discord guild object
 * @returns {Promise<GuildMember|User|null>} GuildMember if in guild, User otherwise, or null if not found
 */
export async function parseUser(input, guild) {
  if (!input) return null;

  // Remove mention formatting if present (<@123456789> or <@!123456789>)
  const userId = input.replace(/[<@!>]/g, '');

  // Validate Discord ID format (17-20 digits)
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
