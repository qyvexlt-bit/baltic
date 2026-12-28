"""Paleisk: python atnaujinti_bota.py bot.py  (vietoj bot.py – tavo boto failas)."""
import re
import shutil
import sys

NEW = '''def giveaway_embed(opens: int, total: int) -> discord.Embed:
    text = (f"**🚀 Serverio atidarymas**\\n<t:{opens}:F> (<t:{opens}:R>)\\n\\n"
            f"**🎁 Giveaway: {GIVEAWAY_CREDITS} kreditų**\\n"
            "Skirtas ir tiems, kurie **neturi invite**. Invite nereikia!\\n"
            "Tiesiog spausk **Dalyvauti**.\\n\\n"
            f"👥 Dalyvauja: **{total}**\\n\\n"
            f"⏳ Laikmatis: {OPENING_URL}")
    return discord.Embed(title="BalticRP.lt giveaway", url=OPENING_URL,
                         description=text, color=COLOR)


async def participant_count() -> int:
    rows, _ = await db("SELECT COUNT(*) FROM `balticrp_giveaway`")
    return int(rows[0][0])


class GiveawayView(discord.ui.View):
    def __init__(self):
        super().__init__(timeout=None)
        self.add_item(discord.ui.Button(label="Laikmatis / Plačiau", url=OPENING_URL))

    async def on_error(self, interaction: discord.Interaction, error: Exception, item: discord.ui.Item):
        await report_error(interaction, error)

    @discord.ui.button(label="Dalyvauti", emoji="🎁", style=discord.ButtonStyle.success,
                       custom_id="giveaway:join")
    async def join(self, interaction: discord.Interaction, button: discord.ui.Button):
        await interaction.response.defer(ephemeral=True)
        if await get_setting("winner"):
            return await interaction.followup.send("Giveaway jau pasibaigė.", ephemeral=True)
        _, added = await db("INSERT IGNORE INTO `balticrp_giveaway` (`discord_id`) VALUES (%s)",
                            (str(interaction.user.id),))
        total = await participant_count()
        try:
            await interaction.message.edit(embed=giveaway_embed(await opening_ts(), total))
        except discord.HTTPException as e:
            print(f"[GIVEAWAY] skaičiaus neatnaujinau: {e!r}")
        await interaction.followup.send(
            f"{E['success']} {'Tu dalyvauji!' if added else 'Jau dalyvauji.'} Iš viso dalyvauja: **{total}**.",
            ephemeral=True)


def _can_announce(member) -> bool:
    return isinstance(member, discord.Member) and is_high(member)


@bot.listen("on_message")
async def announce_listener(message: discord.Message):
    if message.author.bot or message.guild is None or message.content.strip() != ANNOUNCE_TRIGGER:
        return
    if not _can_announce(message.author):
        return
    try:
        opens, total = await opening_ts(), await participant_count()
    except Exception as e:
        print(f"[ANNOUNCE] DB klaida: {e}")
        opens, total = DEFAULT_OPENING, 0
    try:
        await message.channel.send(embed=giveaway_embed(opens, total), view=GiveawayView())
    except discord.HTTPException as e:
        print(f"[ANNOUNCE] #{message.channel}: {e!r}")
        await dm(message.author, f"Negaliu paskelbti kanale {message.channel.mention}. "
                                 "Duok botui „Send Messages“ ir „Embed Links“ teises.")
        return
    try:
        await message.delete()
    except discord.HTTPException as e:
        print(f"[ANNOUNCE] neištryniau žinutės: {e}")


'''

path = sys.argv[1] if len(sys.argv) > 1 else "bot.py"
with open(path, encoding="utf-8") as f:
    src = f.read()

start = src.find("class GiveawayView(discord.ui.View):")
end = src.find('@bot.command(name="atidarymas")')
old_check = " and await invite_count(int(uid)) >= GIVEAWAY_MIN_INVITES"
if start < 0 or end < start or old_check not in src or 'ANNOUNCE_TRIGGER = "123"' not in src:
    sys.exit("Failas neatitinka (arba jau atnaujintas). Nieko nepakeista.")

src = src[:start] + NEW + src[end:]
src = src.replace(old_check, "").replace('ANNOUNCE_TRIGGER = "123"', 'ANNOUNCE_TRIGGER = "12345"')
compile(src, path, "exec")
shutil.copy(path, path + ".bak")
with open(path, "w", encoding="utf-8") as f:
    f.write(src)
print("Atnaujinta. Senas failas:", path + ".bak. Perkrauk botą.")
