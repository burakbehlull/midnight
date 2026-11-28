# Midnight
Server Public bot built with Discord v14 version, integrated with slash and prefix commands

` node version: 22.20.0 `

## Usage:

Operating path:

**Libs install**  : ` npm start `

**Slash commands load**  : ` npm start `

**Start command** : ` npm start `

**Bot and web panel start command** : ` npm run all `

### 🐧 Ubuntu/Linux Setup

For Ubuntu/Linux users running Puppeteer commands (`.profile`, `.game`), install Chromium:

**Quick Setup (Recommended):**
```bash
chmod +x scripts/ubuntu-chromium-setup.sh
sudo bash scripts/ubuntu-chromium-setup.sh
```

**Manual Setup:**
```bash
sudo apt install chromium-browser
```

The bot will automatically detect and use the system Chrome. No `.env` configuration needed!

For detailed setup instructions, see: [`docs/ubuntu-chromium-setup.md`](docs/ubuntu-chromium-setup.md)

---

To enter bot settings, create an .env file, there is an example ` .env ` file named **.env-example** in the project.

```
MONGO_URI = 
GEMINI_API_KEY = 

// MOD 
TOKEN = 
BOT_ID = 
PREFIX = .

// GUARD
GUARD_TOKEN = 
GUARD_BOT_ID = 
GUARD_PREFIX = 
```

Create ` config.json ` file and set permission settings:
```json
{
    "BOT_OWNER_IDS": [], // safe bot owner ids
    "DEVELOPMENT_MODE": false,
    "AUTO_SLASH_COMMAND_DEPLOY": false,

    "ACTIVITY_NAME": "only Miguel",
	"ACTIVITY_TYPE": 3,
	"ACTIVITY_STATUS": "idle",


    "AI": {
		"ReplyCommand": true, // .ai Hello!
		"ReplyWrapper": false // @reply Hello!
	}
}
```

### contents: Bot Commands
| command | comment | values | situation |
| ------ | ------ | ------ | ------ |
| **yaz** | This command allows you to write from the bot | text | stable |
| **client-load** | Client emoji load | emoji, emoji name | stable |
| **client-list** | Client emoji load | emoji | stable |
| **eval** | command test | text | stable |

### contents: General User
| command | comment | values | situation |
| ------ | ------ | ------ | ------ |
| **help** | helps user | .. | un-stable |
| **ai** | chat with ai | message | stable |
| **pull** | Pulls the tagged user | user | stable |
| **where** | Show your user | user | stable |
| **go** | Goes to the user you were tagged in | user | stable |
| **afk** | AFK mode | reason | stable |
| **avatar** | Shows user avatar | user | stable |
| **server-avatar** | gets server avatar | .. | stable |
| **server-banner** | gets server banner | .. | stable |
| **device** | Shows user device | user | stable |
| **use** | Spotify, etc.. theme change | spotify, item | stable |
| **gif** | Converts the uploaded photo into a GIF (works in DM and guilds) | attachment | stable |


### contents: Mod
| command | comment | values | situation |
| ------ | ------ | ------ | ------ |
| **ban** | Ban the user | user -ticket, id- | stable |
| **unban** | Unban the user | user id | stable |
| **forceban** | Force ban the user | user id | stable |
| **unforceban** | Unforceban the user | user id | stable |
| **godban** | Banning from shared servers | user or user id | stable |
| **ungodban** | Unbanning from shared servers | user or user id | stable |
| **ban-list** | Ban list | user id | stable |
| **kick** | Kick the user | user -ticket, id- | stable |
| **mass-ban** | Mass ban users | users | stable |
| **unmass-ban** | Mass unban users | users | stable |
| **vmute** | Throws voice mute on tagged user | user, second -exp. 10m -, reason | stable |
| **vunmute** | Unmute | user, reason | stable |
| **mute** | Throws chat mute on tagged user | user, reason | stable |
| **unmute** | user unmute for chat | user, reason | stable |
| **nuke** | Refreshes the channel | channel | stable |
| **snipe** |  Shows last deleted message | .. | stable |
| **punish-info** |  Show user punish info | punish id | stable |
| **lock** | lock to Chat | .. | stable |
| **allvmute** | Mutes all user in channel | channel | stable |
| **allvunmute** | Unmutes all user in channel | channel | stable |
| **timeout** | Add emoji to guilds | user, time | stable |
| **untimeout** | removes user timeout | user | stable |
| **addemoji** | Add emoji to guilds | emoji or url, name | stable |
| **role** | Gives and takes the user | user, role | stable |
| **clear** | Deletes messages | amount | stable |
| **streamer** | Gives streamer role | user | stable |
| **vip** | Gives vip role | user | stable |
| **photo** | Gives photo role | user | stable |
| **tag** | Sets the server tag | .. | stable |
| **sesgir** | Join voice channel | channelId | stable |
| **sescik** | Leave voice channel | .. | stable |
| **say** | Guild information | ... | stable |
| **nick** | Change user, user nick name history | user, name | stable |
| **rollog** | Show user roles history | user | stable |
| **actions** | Show actions groups | show, create, delete, remove | stable |


### contents: Staff
| command | comment | values | situation |
| ------ | ------ | ------ | ------ |
| **active-penalties** | show user active penalties | user | stable |
| **tasks** | staff tasks | me, user | stable |
| **authority** | take and pull staff  | user | stable |
| **yetkililerim** | staffs of moderation user  | .. | stable |
| **topyetkili** | top staff  | .. | stable |
| **punish** | user gives punish  | user, reason | stable |
| **warn** | user gives warn  | user, reason | stable |
| **jail** | user gives jail  | user, duration, reason | stable |
| **unjail** | user unjail  | user | stable |
| **record** | record of user | user | stable |
| **register** | Saves the user you tagged in | user, name, age | stable |
| **unregistered** | Gives the user | user | stable |

### contents: Stat and Level, Invite
| command | comment | values | situation |
| ------ | ------ | ------ | ------ |
| **top** | shows server top stats, levels, invites | .. | stable |
| **stat** | shows user statics, level, invites | self, user | stable |

### contents: Setting and Setup
| command | comment | values | situation |
| ------ | ------ | ------ | ------ |
| **commandpanel** | authority ones command systems | .. | stable |
| **customcommand** | create custom command | add, edit, delete | stable |
| **ticket-setup** | creates embed tickets | .. | stable |
| **room-setup** | private room creater | .. | stable |
| **confession-setup** | people are open or anonymous confessors | channel | stable |
| **booster-panel-setup** | booster is special feature | .. | stable |
| **self-register-setup** | register embed | .. | stable |


### contents: Economy
| command | comment | values | situation |
| ------ | ------ | ------ | ------ |
| **shop** | shop marketplace | .. | stable |
| **cash** | users cash | .. | stable |
| **cookie** | users give to cookie daily | user | stable |
| **buy** | buy item | item id | stable |
| **sell** | sell item | item id, amount | stable |
| **daily** | daily moeny | .. | stable |
| **heart** | users give to heart daily | .. | stable |
| **send** | users send money | user, money | stable |
| **envanter** | users envanter | .. | stable |
| **kripto** | crypto/stock exchange (prices, buy/sell, portfolio, history) | .. | stable |
| **bank** | bank panel: bank picker (registered banks listed first), demand deposit/withdraw, term deposit (7/14/21/30-day buttons with payout preview), loans (daily interest, overdue x4), per-user history; `.bank` starts a bank setup request | bank name (when opening) | stable |
| **mybank** | your registered accounts + the bank you manage (CEO/partner); "Bankamı Yönet" opens the management panel (status, deposits/loans, account balances, adjustable rates) | .. | stable |

### contents: Social
| command | comment | values | situation |
| ------ | ------ | ------ | ------ |
| **profile** | users profile | .. | stable |
| **family** | show family | .. | stable |
| **marry** | users marries | user, ring item id | stable |
| **divorce** | user divorce | .. | stable |
| **fosterling** | adoption order | user | stable |
| **fosterleave** | user leave | .. | stable |
| **fosterdismiss** | kick user | user | stable |

### contents: Fun and Game
| command | comment | values | situation |
| ------ | ------ | ------ | ------ |
| **gamestat** | user and top stats | me, user | stable |
| **spotify** | .. | me, user | stable |
| **pet** | adopt pet | self, adopt, love, heal, play, sleep, name, feed, leaderboard | stable |
| **game** | shows the game the user is currently playing as a card (icon, game name, playtime) | me, user | stable |
| **ship** | ships | random or user and second user | stable |
| **nickship** | ships | random or user and second user | stable |
| **slot** | game | bet amount | stable |
| **rulet** | shows server rules  | user, bet amount | stable |
| **xox** | shows server rules  | user, bet amount | stable |
| **wordgame** | two user bet game 1 and 2 word letter mode | user, bet amount | stable |
| **wordbuilding** | word-building game | channel | stable |
| **wordbomb** | word bomb duel (type a valid word starting with the given syllable, pass the bomb) | user and bet amount | stable |
| **gofishing** | take fish | bet amount (1 userly), user and bet amount (userly) | stable |
| **blackjack** | blackjack | bet amount | stable |
| **mines** | mines game | bet amount | stable |
| **scratchcard** | scratchcard game | bet amount | stable |
| **wheel** | wheel game | bet amount | stable |
| **dice** | dice duel (7 over/under single, higher roll wins PvP) | bet amount and over/under (1 userly), user and bet amount (userly) | stable |
| **hilo** | predict whether the next card will be high or low | bet amount | stable |
| **bingo** | bingo / tombola (1-90 drawn, system rolls a random 3x3 card shown as buttons, optional "Sayı Gir" button to enter your own numbers, first to complete a line takes the pot) | bet amount | stable |
| **keno** | keno (pick 10 of 1-80, system draws 20) | bet amount and 10 numbers, or "rastgele" | stable |
| **kiss** | kiss user | user | stable |
| **slap** | slaps user | user | stable |
| **hug** | hugs user | user | stable |
| **fuck** | fxck user | user | stable |




### events:
| feature | comment | set command |
| ------ | ------ | ------ | 
| otorole | Gives automatic roles to users | Can be set with the /settings Auto Role command |
| spotify-match | Creates a Spotify match card for users in the server. | Can be set with the /settings Spotify Match command |

**libs** uses:
| Helper | Comment | Use | 
| -------- | -------- | -------- | 
| themeBuilder | A newer and more colorful message enrichment class than Message Sender. | new themeBuilder() | 
| Core | The bot's framework—including various command and event-handling snippets, as well as the deploy commands—is located here. | new Core() | 


**Permission Manager** functions and uses:
| Function | Values | Use | 
| -------- | -------- | -------- | 
| .control() | Checks the permissions and returns true accordingly. | .control(...flags) | 
| .isOwners() | .. | Returns true if there is an id equal to the specified id. | 
| .isRoles() | ... | Returns true if there is an id equal to the specified id. | 
| .isAuthority() | authorities | .isAuthority(userId, new PermissionManager().flags.Administrator) | 
| .isGuildOwner() | .. | Returns true if the user using the command is the owner. PM.isGuildOwner() | 
| .selectOwnerIds() | ..userIds | Returns true if the user using the command is the users. PM.selectOwnerIds(userId) | 
|
**helpers** functions and uses:
| Helper | Comment | Use | 
| -------- | -------- | -------- | 
| utils | You can handle fetching a user or channel with a single function within the `utils` class. | new Utils() | 
| messageSender | Helps with responsiveness and rich embed creation | new messageSender() | 
| loaders | This file contains the commands, events, and deployment code. Everything is modular. | new messageSender() | 
| misc | Contains many auxiliary functions | misc.callFunction() | 
| components | A class that makes the components offered by Discord Js more useful | new Button(), new Modal() | 


### Authority command inside object keys
```json
permissions: {
    enabled: true // default true
    authorities: [],
    user: [],
    roles: []
}
```

### Easy access through shared use: Manager class
```js
import Manager from '#managers';

const manager = new Manager(client, { action: interaction || message  })

await manager.authority() // Access to permissionManager class
await manager.authority.control() // Access to permissionManager class
await manager.authority.flags() // Access to permissionManager class to FLAGS


await manager.theme.embedThemeBuilder() // Access to themeBuilder
await manager.sender.reply() // Access to messageSender


await manager.utils // Access to utils class

await manager.theme.themes // Access to themes
await manager.theme.colors // Access to colors

await manager.audit // Access to AuditLogEvents

await manager.config // Access to config.json


const manager = new Manager(
    client, 
    {   
        action: interaction || message, 
        authority: { action: // It can also take action internally, in a specific way. }, 
        theme: {}, 
        utils: {}, 
        sender: {}  
    }
)
```

### Example theme builder class: themeBuilder
```js
import { themeBuilder } from '#libs'
import { themes } from '#data'

const tb = new themeBuilder(unkown) // interaction || message

const theme = tb.embedThemeBuilder(themes.success, {
  action: false,
  author: tb.getNameAndAvatars("guild"),
  description: "example",
  footer: tb.getNameAndAvatars("user")
})

tb.send({embed: theme, id: "channel id"})

tb.send({embed: theme, reply: true}) // reaction: reply
tb.send({embed: theme}) // reaction: message in channel

// action is true
theme.reply() 
theme.send()
```

### Example theme builder class: messageSender
```js
import { messageSender } from '#helpers'

const sender = new messageSender(unkown); // interaction || message

sender.embed({
    title, 
    description, 
    image, 
    thumbnail, 
    fields, 
    author, 
    color, 
    footer, 
    timestamp
})

sender.classic(text)
sender.errorEmbed(text)

sender.send()
sender.send(embed, channelId, components)

sender.reply(content, userSees, components)
sender.reply()

```

## 🛡️ Guard Bot System

**Midnight Guard** is a powerful security bot that protects your Discord server from unauthorized actions. It runs separately alongside the main bot to provide comprehensive server protection.

### Features:
- **Role Protection**: Prevents unauthorized role creation, deletion, and modifications
- **Channel Protection**: Guards against channel manipulation (create, delete, update)
- **Ban/Kick Protection**: Monitors and prevents mass bans and kicks
- **Bot Protection**: Controls which bots can be added to the server
- **Vanity URL Protection**: Prevents vanity URL changes
- **Anti-Spam**: Detects and punishes spammers
- **Anti-Advertisement**: Blocks advertisement messages
- **Backup System**: Automatic server backups with configurable intervals
- **Whitelist System**: Safe users, roles, and bots bypass all restrictions
- **Smart Punishment**: Configurable actions (jail, kick, ban) for violations
- **Detailed Logging**: Comprehensive audit logs for all guard actions

### Guard Commands:
| command | comment | values | situation |
| ------ | ------ | ------ | ------ |
| **guard-panel** | Opens the comprehensive guard control panel | .. | stable |
| **yt** | Lock/unlock server permissions (role management) | .. | stable |
| **backup** | Server backup operations (create, load, list) | action, backup id | stable |
| **guard-user-info** | Shows user's guard profile and violations | user | stable |

### Guard Protection Types:
- **Role Guard**: Create, Delete, Update protection
- **Channel Guard**: Create, Delete, Update protection
- **Ban Guard**: Prevents mass bans
- **Kick Guard**: Prevents mass kicks
- **Role Assign Guard**: Monitors role assignments to protected roles
- **Bot Guard**: Controls bot additions
- **Guild Update Guard**: Prevents server settings changes
- **Vanity Guard**: Protects vanity URL
- **Spam Guard**: Anti-spam protection
- **Advertisement Guard**: Anti-advertisement protection

### Setup Guard Bot:
1. Add guard bot credentials to `.env`:
```
GUARD_TOKEN = your_guard_bot_token
GUARD_BOT_ID = your_guard_bot_id
GUARD_PREFIX = .
```

2. Start both bots:
```bash
npm run all
```

3. Configure guard settings:
```bash
.guard-panel
```

4. Add safe users/roles:
- Open guard panel
- Navigate to Security Settings
- Add trusted users and roles
- Configure whitelist bots

### Guard Panel Features:
- **Security Settings**: Manage safe users, roles, bots, and protected roles
- **Guard Settings**: Toggle individual protection types
- **Limit Settings**: Configure action limits (10-minute windows)
- **Punishment Settings**: Customize penalties for violations
- **Backup Settings**: Configure automatic backups
- **Log Settings**: Set log channels
- **Command Permissions**: Manage command access
- **Anti-Spam Settings**: Configure spam thresholds

### How It Works:
1. Guard bot monitors all server actions through Discord events
2. Checks if action is performed by safe/whitelisted user
3. Verifies action against configured limits
4. If violation detected:
   - Reverses the action (if possible)
   - Applies configured punishment
   - Logs the incident
   - Notifies administrators

### Example Workflow:
```
User tries to delete a role
↓
Guard checks: Is user safe? → NO
↓
Guard checks: Is role protected? → YES
↓
Guard checks: Delete limit exceeded? → YES
↓
Actions:
1. Restore the role from backup
2. Remove permissions from violator
3. Apply punishment (jail/kick/ban)
4. Log to audit channel
```

---

## 🔐 Security & Authentication System

**Midnight Dashboard** includes a comprehensive security system with JWT authentication, role-based access control, and audit logging.

### Features:
- ✅ **JWT Authentication**: Secure token-based authentication with 7-day expiry
- ✅ **Role-Based Access Control**: Superadmin and Admin roles with different permissions
- ✅ **Audit Logging**: All admin actions are logged with timestamps, IP addresses, and details
- ✅ **CORS Protection**: Prevents unauthorized cross-origin requests
- ✅ **Rate Limiting**: Protection against DDoS and brute force attacks
- ✅ **Password Hashing**: Bcrypt encryption for secure password storage
- ✅ **IP Whitelisting**: Optional IP-based access control
- ✅ **Session Management**: Automatic logout on token expiration

### Security Endpoints:

#### Authentication (`/api/auth`)
| Endpoint | Method | Description | Auth Required |
|----------|--------|-------------|---------------|
| `/api/auth/login` | POST | Login with username/password | No |
| `/api/auth/verify` | GET | Verify JWT token validity | Yes |
| `/api/auth/logout` | POST | Logout and invalidate session | Yes |
| `/api/auth/me` | GET | Get current user info | Yes |

#### Admin Management (`/api/admin-management`) - Superadmin Only
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/admin-management/list` | GET | List all admins |
| `/api/admin-management/create` | POST | Create new admin |
| `/api/admin-management/:id` | DELETE | Delete admin |
| `/api/admin-management/:id/role` | PATCH | Change admin role |
| `/api/admin-management/:id/toggle-active` | PATCH | Activate/deactivate admin |
| `/api/admin-management/:id/password` | PATCH | Change admin password |

#### Audit Logs (`/api/audit-logs`)
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/audit-logs` | GET | Get audit logs (paginated, filterable) |
| `/api/audit-logs/stats` | GET | Get statistics (total, success, failed) |
| `/api/audit-logs/actions` | GET | Get available action types |
| `/api/audit-logs/:id` | GET | Get specific log details |

### Security Configuration

Add these to your `.env` file:

```env
# JWT Configuration (REQUIRED)
JWT_SECRET=your_secure_random_secret_key_min_32_chars

# CORS Configuration (REQUIRED)
ALLOWED_ORIGINS=http://130.61.140.34:8000,http://localhost:8000

# Optional: IP Whitelist
ALLOWED_IPS=130.61.140.34,127.0.0.1

# API Port
PORT=3001
```

**Generate JWT Secret:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Rate Limiting:
- **General API**: 100 requests per 15 minutes
- **Authentication**: 5 requests per 15 minutes (prevents brute force)

### Logged Actions (17 Types):
1. `ADMIN_LOGIN` - Successful login
2. `ADMIN_LOGOUT` - Logout
3. `ADMIN_CREATED` - New admin created
4. `ADMIN_DELETED` - Admin deleted
5. `ADMIN_ROLE_CHANGED` - Role modified
6. `ADMIN_ACTIVATED` - Account activated
7. `ADMIN_DEACTIVATED` - Account deactivated
8. `ADMIN_PASSWORD_CHANGED` - Password updated
9. `CUSTOM_COMMAND_CREATED` - Custom command created
10. `CUSTOM_COMMAND_UPDATED` - Custom command updated
11. `CUSTOM_COMMAND_DELETED` - Custom command deleted
12. `CUSTOM_COMMAND_TOGGLED` - Custom command toggled
13. `CONFIG_UPDATED` - Configuration changed
14. `BACKUP_CREATED` - Backup created
15. `BACKUP_RESTORED` - Backup restored
16. `DATA_EXPORTED` - Data exported
17. `UNAUTHORIZED_ACCESS_ATTEMPT` - Failed access attempt

### Creating Superadmin

Use the interactive CLI script to create your first superadmin:

```bash
node scripts/create-superadmin.js
```

The script will ask for:
1. Username (3-30 characters)
2. Password (minimum 8 characters)
3. Password confirmation

**Example:**
```
=== Midnight Superadmin Oluşturma ===

Kullanıcı adı: admin
Şifre: ********
Şifreyi onayla: ********

✓ Superadmin başarıyla oluşturuldu!

Giriş Bilgileri:
- Kullanıcı adı: admin
- Rol: superadmin
```

**Security Notes:**
- Store credentials securely
- Use a strong, unique password (12+ characters recommended)
- Only create ONE superadmin account
- Additional admins can be created through the dashboard

### Dashboard Access Control

#### Public Routes:
- `/login` - Login page (accessible to everyone)

#### Protected Routes (Authentication Required):
- `/` - Dashboard (home)
- `/admin` - Admin panel
- `/economy/global` - Global economy
- `/banks` - Banks management
- `/bot/settings` - Bot settings
- `/guard` - Guard system
- `/stats/:guildId` - Server statistics
- `/leaderboard/:guildId` - Leaderboards
- `/guilds/:guildId/users` - Guild users
- `/guilds/:guildId/actions` - Action groups
- `/guilds/:guildId/settings` - Guild settings
- `/audit-logs` - Audit logs (all admins can view)

#### Superadmin Only Routes:
- `/admin-management` - Admin management (create, edit, delete admins)

### How Authentication Works:

1. **Login:**
   - User enters username and password at `/login`
   - API validates credentials and returns JWT token
   - Token is stored in `localStorage`
   - User is redirected to dashboard

2. **Protected Routes:**
   - Every protected route checks for valid token
   - Token is sent with every API request in `Authorization` header
   - Invalid/expired tokens redirect to login

3. **Token Expiry:**
   - Tokens expire after 7 days
   - Automatic logout on expiration
   - User must re-login for new token

4. **Role-Based Access:**
   - Superadmin: Full access to all features
   - Admin: Access to all features except admin management

### Admin Management (Superadmin Only)

Access via dashboard: Click user dropdown (top-right) → "Admin Yönetimi"

**Available Actions:**
1. **Create Admin**: Add new admin or superadmin accounts
2. **View Admins**: See all admins with their roles, status, and last login
3. **Change Role**: Promote admin to superadmin or demote to admin
4. **Toggle Active**: Activate or deactivate admin accounts
5. **Change Password**: Update admin passwords
6. **Delete Admin**: Permanently remove admin accounts

**Features:**
- Real-time admin list with status indicators
- Quick role switching
- Password change with confirmation
- Account activation/deactivation toggle
- Delete with confirmation modal
- All actions are logged in audit logs

### Audit Logs

Access via dashboard: Click user dropdown (top-right) → "Aktivite Logları"

**Features:**
- **Stats Cards**: Total actions, successful, failed, unique admins
- **Advanced Filters**:
  - Action type (17 types)
  - Admin username
  - Success/failure status
  - Date range (start and end date)
- **Detailed Log Table**:
  - Timestamp (date and time)
  - Admin username
  - Action type (color-coded badges)
  - Action details
  - IP address
  - Success/failure status
- **Pagination**: 20 logs per page with previous/next navigation

**Use Cases:**
- Track who did what and when
- Monitor admin activities
- Detect unauthorized access attempts
- Audit trail for security compliance
- Debug issues by checking action history

---

## 🚀 PM2 Process Management (Production)

**PM2** is a production process manager for Node.js applications with built-in load balancer, monitoring, and automatic restarts.

### Why Use PM2?
- ✅ Automatic restart on crash
- ✅ Zero-downtime reload
- ✅ Process monitoring
- ✅ Log management
- ✅ Startup script (auto-start on reboot)
- ✅ Multiple process support

### Quick Start

#### 1. Install PM2 (if not installed)
```bash
npm install -g pm2
```

#### 2. Using Ecosystem Config (Recommended)

The project includes a pre-configured `ecosystem.config.cjs` file that manages all services:

```bash
# Start all services
pm2 start ecosystem.config.cjs

# Save process list
pm2 save

# Setup auto-start on system reboot
pm2 startup
```

This will start:
- **midnight-bot**: Main Discord bot
- **midnight-api**: API server (port 3001)
- **midnight-dashboard**: Dashboard (port 8000)

#### 3. Using Start Script (Easiest)

```bash
# Make script executable
chmod +x start-pm2.sh

# Run the script
./start-pm2.sh
```

The script will:
1. Check if PM2 is installed
2. Stop old processes
3. Start all services using ecosystem config
4. Save process list
5. Setup startup script
6. Show status

### PM2 Commands

#### Basic Commands:
```bash
# List all processes
pm2 list

# View real-time logs (all services)
pm2 logs

# View logs for specific service
pm2 logs midnight-bot
pm2 logs midnight-api
pm2 logs midnight-dashboard

# Monitor CPU/Memory usage
pm2 monit

# Show detailed info
pm2 info midnight-bot

# Stop all services
pm2 stop all

# Restart all services
pm2 restart all

# Delete all processes
pm2 delete all
```

#### Individual Service Management:
```bash
# Restart specific service
pm2 restart midnight-bot
pm2 restart midnight-api
pm2 restart midnight-dashboard

# Stop specific service
pm2 stop midnight-bot

# Delete specific service
pm2 delete midnight-dashboard
```

#### Logs Management:
```bash
# View logs with line limit
pm2 logs --lines 100

# Clear all logs
pm2 flush

# View only error logs
pm2 logs --err

# Save logs to file
pm2 logs > logs.txt
```

### Manual Start (Alternative)

If you prefer to start services manually without ecosystem config:

```bash
# Start bot
cd ~/projects/midnight
pm2 start main.js --name "midnight-bot"

# Start API
pm2 start api/server.js --name "midnight-api" --cwd ~/projects/midnight

# Start dashboard (dev mode)
cd ~/projects/midnight/dashboard
pm2 start npm --name "midnight-dashboard" -- run dev

# Save all
pm2 save
```

### Production Build (Recommended)

For better performance, build the dashboard and serve static files:

```bash
# 1. Build dashboard
cd ~/projects/midnight/dashboard
npm run build

# 2. Install serve (if not installed)
npm install -g serve

# 3. Start services with PM2
cd ~/projects/midnight
pm2 start ecosystem.config.cjs

# 4. Save and setup auto-start
pm2 save
pm2 startup
```

The ecosystem config is already set up to serve the built dashboard using `serve`.

### Ecosystem Config Structure

The `ecosystem.config.cjs` file contains configuration for all services:

```javascript
module.exports = {
  apps: [
    {
      name: 'midnight-bot',
      script: 'main.js',
      cwd: '/home/ubuntu/projects/midnight',
      // ... other settings
    },
    {
      name: 'midnight-dashboard',
      script: 'npm',
      args: 'run dev',
      cwd: '/home/ubuntu/projects/midnight/dashboard',
      // ... other settings
    },
    {
      name: 'midnight-api',
      script: 'api/server.js',
      cwd: '/home/ubuntu/projects/midnight',
      // ... other settings
    }
  ]
};
```

### Troubleshooting PM2

#### Dashboard Not Starting:
```bash
# Check logs
pm2 logs midnight-dashboard --lines 50

# Check if port 8000 is in use
sudo lsof -i :8000

# Kill process on port 8000
sudo kill -9 $(lsof -t -i:8000)

# Restart dashboard
pm2 restart midnight-dashboard
```

#### Bot Token Error:
```bash
# Check .env file
cat .env | grep TOKEN

# Update token in .env
nano .env

# Restart bot
pm2 restart midnight-bot
```

#### MongoDB Connection Error:
```bash
# Check MongoDB status
sudo systemctl status mongod

# Start MongoDB
sudo systemctl start mongod

# Restart API
pm2 restart midnight-api
```

#### High Memory Usage:
```bash
# Check memory usage
pm2 monit

# Restart specific service
pm2 restart midnight-bot

# Or restart all
pm2 restart all
```

### Auto-Start on Reboot

PM2 can automatically start your services when the server reboots:

```bash
# Generate startup script
pm2 startup

# Follow the instructions shown (usually requires sudo)
# Example output:
# sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u ubuntu --hp /home/ubuntu

# After running the startup command, save your process list
pm2 save
```

### PM2 Web Dashboard (Optional)

Install PM2 web monitoring:

```bash
# Install PM2 Plus (optional)
pm2 install pm2-server-monit

# View in terminal
pm2 monit
```

### Log Files Location

PM2 logs are stored in:
```
/home/ubuntu/.pm2/logs/
├── midnight-bot-error.log
├── midnight-bot-out.log
├── midnight-dashboard-error.log
├── midnight-dashboard-out.log
├── midnight-api-error.log
└── midnight-api-out.log
```

Or custom locations defined in `ecosystem.config.cjs`:
```
/home/ubuntu/projects/midnight/logs/
├── bot-error.log
├── bot-out.log
├── dashboard-error.log
├── dashboard-out.log
├── api-error.log
└── api-out.log
```

### Best Practices

1. **Always save after changes:**
   ```bash
   pm2 save
   ```

2. **Check logs regularly:**
   ```bash
   pm2 logs --lines 100
   ```

3. **Monitor resource usage:**
   ```bash
   pm2 monit
   ```

4. **Restart after updates:**
   ```bash
   git pull
   pm2 restart all
   ```

5. **Use ecosystem config** for consistent deployments

6. **Build dashboard** for production (better performance)

### Complete Setup Example (Ubuntu)

```bash
# 1. Navigate to project
cd ~/projects/midnight

# 2. Install dependencies
npm install

# 3. Install dashboard dependencies
cd dashboard
npm install
cd ..

# 4. Build dashboard
cd dashboard
npm run build
cd ..

# 5. Install PM2 globally
npm install -g pm2

# 6. Configure environment
cp .env-example .env
nano .env  # Edit with your tokens and settings

# 7. Create superadmin
node scripts/create-superadmin.js

# 8. Start all services with PM2
chmod +x start-pm2.sh
./start-pm2.sh

# 9. Check status
pm2 list
pm2 logs

# 10. Access dashboard
# Open browser: http://your-server-ip:8000/login
```

---

## 📚 Additional Documentation

For detailed guides, see:
- **SECURITY_SYSTEM_SETUP.md** - Complete security system documentation
- **SECURITY_QUICK_START.md** - Quick reference for security features
- **PM2_SETUP.md** - Detailed PM2 setup and troubleshooting
- **MOBILE_RESPONSIVE_SUMMARY.md** - Mobile responsive design guide
- **docs/ubuntu-chromium-setup.md** - Chromium setup for Ubuntu

---

## 📝 License

MIT License - See LICENSE file for details

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📧 Support

For issues or questions, please open an issue on GitHub.

---

**Made with ❤️ for Discord communities**
