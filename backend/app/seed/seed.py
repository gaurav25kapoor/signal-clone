import datetime
import os
from sqlalchemy.orm import Session
from app.db.database import SessionLocal
from app.models import Base
from app.models.user import User
from app.models.contact import Contact
from app.models.conversation import Conversation
from app.models.conversation_member import ConversationMember
from app.models.message import Message
from app.models.message_status import MessageStatus
from app.models.session import Session as UserSession
from app.models.attachment import Attachment
from app.models.reply import Reply
from app.models.message_reaction import MessageReaction
from app.models.group import Group
from app.models.group_member import GroupMember
from app.models.user_settings import UserSettings
from app.models.notification import Notification
from app.core.security import get_password_hash

def should_seed_db(db: Session) -> bool:
    seed_enabled = os.getenv("SEED_DB", "").strip().lower()
    if seed_enabled not in {"1", "true", "yes", "on"}:
        return False

    has_existing_data = db.query(User).first() is not None
    return not has_existing_data


def seed_db():
    db: Session = SessionLocal()
    try:
        if not should_seed_db(db):
            print("Skipping database seeding because data already exists or SEED_DB is not enabled.")
            return

        # 1. Clear existing database
        db.query(Notification).delete()
        db.query(UserSession).delete()
        db.query(MessageReaction).delete()
        db.query(Reply).delete()
        db.query(Attachment).delete()
        db.query(MessageStatus).delete()
        db.query(Message).delete()
        db.query(GroupMember).delete()
        db.query(Group).delete()
        db.query(ConversationMember).delete()
        db.query(Conversation).delete()
        db.query(Contact).delete()
        db.query(UserSettings).delete()
        db.query(User).delete()
        db.commit()

        print("Seeding database with 15 users, 10 conversations (6 direct, 4 groups), and 285 realistic messages...")

        password_hash = get_password_hash("password123")

        # 2. Create 15 Users (some online, some offline)
        users_data = [
            ("alice", "Alice Vance", "+1111111111", True, None, "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150"),
            ("bob", "Bob Miller", "+2222222222", True, None, "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150"),
            ("charlie", "Charlie Brown", "+3333333333", False, datetime.datetime.utcnow() - datetime.timedelta(hours=2), "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150"),
            ("david", "David Clark", "+4444444444", True, None, "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150"),
            ("eva", "Eva Smith", "+5555555555", False, datetime.datetime.utcnow() - datetime.timedelta(days=1), "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150"),
            ("frank", "Frank Wright", "+6666666666", True, None, "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150"),
            ("grace", "Grace Hopper", "+7777777777", False, datetime.datetime.utcnow() - datetime.timedelta(hours=5), "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=150"),
            ("henry", "Henry Ford", "+8888888888", True, None, "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150"),
            ("ivy", "Ivy League", "+9999999999", False, datetime.datetime.utcnow() - datetime.timedelta(days=3), "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150"),
            ("jack", "Jack Sparrow", "+1010101010", True, None, "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150"),
            ("karen", "Karen Page", "+1212121212", False, datetime.datetime.utcnow() - datetime.timedelta(minutes=45), "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150"),
            ("leo", "Leo DiCaprio", "+1313131313", True, None, "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150"),
            ("mia", "Mia Wong", "+1414141414", False, datetime.datetime.utcnow() - datetime.timedelta(hours=12), "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=150"),
            ("nathan", "Nathan Drake", "+1515151515", True, None, "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=150"),
            ("olivia", "Olivia Pope", "+1616161616", False, datetime.datetime.utcnow() - datetime.timedelta(days=2), "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=150")
        ]

        users = []
        for username, display_name, phone_number, is_online, last_seen, avatar in users_data:
            user = User(
                username=username,
                display_name=display_name,
                phone_number=phone_number,
                hashed_password=password_hash,
                is_online=is_online,
                last_seen=last_seen,
                avatar_url=avatar
            )
            db.add(user)
            users.append(user)
        
        db.commit()
        for u in users:
            db.refresh(u)

        # Map users by username for easy lookup
        u_map = {u.username: u for u in users}

        for idx, user in enumerate(users):
            db.add(UserSettings(
                user_id=user.id,
                theme=["system", "dark", "light"][idx % 3],
                read_receipts=idx % 5 != 0,
                screen_lock=idx % 7 == 0,
                typing_indicators=True,
                desktop_notifications=idx % 2 == 0,
                notification_sounds=idx % 4 != 0,
                disappearing_messages_seconds=86400 if idx % 6 == 0 else None,
            ))
            db.add(UserSession(
                user_id=user.id,
                token_hash=f"seed-session-{user.username}",
                device_name="Signal Desktop macOS",
                ip_address=f"192.168.1.{20 + idx}",
                user_agent="SignalClone/1.0 seed",
                expires_at=datetime.datetime.utcnow() + datetime.timedelta(days=30),
                is_active=True,
            ))
        db.commit()

        # 3. Create Contacts (Mutual mappings)
        contacts_pairs = [
            ("alice", "bob"), ("alice", "charlie"), ("alice", "david"), ("alice", "mia"), ("alice", "nathan"),
            ("bob", "charlie"), ("bob", "david"), ("bob", "nathan"), ("bob", "olivia"),
            ("charlie", "david"), ("charlie", "eva"),
            ("frank", "grace"), ("frank", "eva"), ("frank", "henry"),
            ("eva", "grace"), ("eva", "henry"),
            ("grace", "henry"),
            ("ivy", "jack"), ("ivy", "karen"), ("ivy", "leo"),
            ("jack", "karen"), ("jack", "leo"),
            ("karen", "leo"),
            ("mia", "nathan"), ("mia", "olivia"),
            ("nathan", "olivia")
        ]

        for u1_name, u2_name in contacts_pairs:
            u1 = u_map[u1_name]
            u2 = u_map[u2_name]
            db.add(Contact(user_id=u1.id, contact_id=u2.id))
            db.add(Contact(user_id=u2.id, contact_id=u1.id))
        db.commit()

        # 4. Create 10 Conversations (6 direct, 4 groups)
        # Alice is the primary demo account and participates in every seeded chat.
        # 6 direct chats:
        conv_ab = Conversation(is_group=False) # Alice & Bob
        conv_ac = Conversation(is_group=False) # Alice & Charlie
        conv_ad = Conversation(is_group=False) # Alice & David
        conv_af = Conversation(is_group=False) # Alice & Frank
        conv_ae = Conversation(is_group=False) # Alice & Eva
        conv_ah = Conversation(is_group=False) # Alice & Henry
        
        # 4 Group chats:
        grp_dev = Conversation(name="Signal Dev Team", is_group=True, avatar_url="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=150")
        grp_book = Conversation(name="Book Club", is_group=True, avatar_url="https://images.unsplash.com/photo-1513001900722-370f803f498d?w=150")
        grp_coffee = Conversation(name="Coffee Lovers", is_group=True, avatar_url="https://images.unsplash.com/photo-1507133750040-4a8f57021571?w=150")
        grp_pm = Conversation(name="Project Management", is_group=True, avatar_url="https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=150")

        conversations = [conv_ab, conv_ac, conv_ad, conv_af, conv_ae, conv_ah, grp_dev, grp_book, grp_coffee, grp_pm]
        for c in conversations:
            db.add(c)
        db.commit()
        for c in conversations:
            db.refresh(c)

        group_owners = {
            grp_dev.id: "alice",
            grp_book.id: "eva",
            grp_coffee.id: "ivy",
            grp_pm.id: "mia",
        }
        group_descriptions = {
            grp_dev.id: "Engineering discussion, releases, and design reviews.",
            grp_book.id: "Monthly reads, chapter notes, and meeting plans.",
            grp_coffee.id: "Cafe finds, brewing tips, and weekend plans.",
            grp_pm.id: "Planning updates, blockers, and delivery decisions.",
        }
        group_rows = {}
        for conv in [grp_dev, grp_book, grp_coffee, grp_pm]:
            conv.description = group_descriptions[conv.id]
            group = Group(
                conversation_id=conv.id,
                owner_id=u_map[group_owners[conv.id]].id,
                name=conv.name,
                description=conv.description,
                avatar_url=conv.avatar_url,
            )
            db.add(group)
            db.commit()
            db.refresh(group)
            group_rows[conv.id] = group

        # 5. Populate Conversation Memberships
        memberships = [
            # Alice & Bob
            (conv_ab.id, "alice", True), (conv_ab.id, "bob", True),
            # Alice & Charlie
            (conv_ac.id, "alice", True), (conv_ac.id, "charlie", True),
            # Alice & David
            (conv_ad.id, "alice", True), (conv_ad.id, "david", True),
            # Alice & Frank
            (conv_af.id, "alice", True), (conv_af.id, "frank", True),
            # Alice & Eva
            (conv_ae.id, "alice", True), (conv_ae.id, "eva", True),
            # Alice & Henry
            (conv_ah.id, "alice", True), (conv_ah.id, "henry", True),
            
            # Group: Signal Dev Team
            (grp_dev.id, "alice", True), (grp_dev.id, "bob", False), (grp_dev.id, "charlie", False), (grp_dev.id, "david", False),
            # Group: Book Club
            (grp_book.id, "eva", True), (grp_book.id, "frank", False), (grp_book.id, "grace", False), (grp_book.id, "henry", False), (grp_book.id, "alice", False),
            # Group: Coffee Lovers
            (grp_coffee.id, "ivy", True), (grp_coffee.id, "jack", False), (grp_coffee.id, "karen", False), (grp_coffee.id, "leo", False), (grp_coffee.id, "alice", False),
            # Group: Project Management
            (grp_pm.id, "mia", True), (grp_pm.id, "nathan", False), (grp_pm.id, "olivia", False), (grp_pm.id, "alice", False), (grp_pm.id, "bob", False)
        ]

        for conv_id, username, is_admin in memberships:
            db.add(ConversationMember(
                conversation_id=conv_id,
                user_id=u_map[username].id,
                is_admin=is_admin,
                is_pinned=username in {"alice", "eva", "mia"}
            ))
            if conv_id in group_rows:
                db.add(GroupMember(
                    group_id=group_rows[conv_id].id,
                    user_id=u_map[username].id,
                    is_admin=is_admin
                ))
        db.commit()

        # 6. Generate 280 Realistic Messages distributed across the 10 conversations
        # Message bank for variety
        alice_phrases = ["Hey there!", "Did you review the PR?", "Awesome!", "Let's jump on a quick call.", "Yes, let's follow the checklist.", "Great job everyone!", "Sounds good to me.", "Any update on this?", "I think we should merge this.", "Looks clean and modular!"]
        bob_phrases = ["Hi!", "Yes, just reviewing it now.", "I noticed a small bug in WS.", "Fixed it, ready to test.", "Double checks look good.", "Typing indicators are fully live now.", "I'll run the seed script.", "Can you test it?", "Light/dark inputs are correct now.", "Perfect! Let me know if you need help."]
        charlie_phrases = ["Hello!", "No, I was away.", "Let me check it.", "Is the DB schema fully normalized?", "I'll verify the SQLite indices.", "Nice work Bob.", "Are we using migrations?", "I'll push the latest migrations.", "Wait a minute.", "Okay, check now."]
        david_phrases = ["Hi all!", "I'm on it.", "Looks good from my side.", "Just tested on Safari and Chrome.", "No layout shifts detected.", "Responsive design is fully functional.", "Let's document the setup instructions.", "Done.", "I'll update the README.", "Awesome stuff guys!"]
        eva_phrases = ["Did anyone read chapter 3?", "I love this book.", "The plot twist was insane.", "Next meeting on Friday?", "Let's vote on the next book.", "I suggest the biography of Alan Turing.", "Great recommendation Frank.", "Let's read that next.", "See you all Friday!"]
        frank_phrases = ["Yes, finished chapter 3.", "Loved the technical details.", "I can present it next time.", "Friday works for me.", "Turing book sounds amazing.", "I have a PDF copy I can share.", "I will upload it to the drive.", "Looking forward to it!"]
        grace_phrases = ["Chapter 3 was very inspiring.", "Turing is my favorite scientist.", "Friday at 6 PM?", "Can we do 7 PM?", "Thanks Frank!", "Count me in.", "I'll join online.", "Have a nice evening!"]
        henry_phrases = ["Just catching up.", "Friday at 7 PM works.", "Turing biography is a classic.", "Count me in too.", "I'll bring some snack ideas.", "Great discussion guys.", "See you soon."]
        generic_phrases = ["Sure!", "Sounds good.", "Okay.", "I'll be there.", "Thanks!", "Awesome.", "Not yet.", "Working on it.", "Almost done.", "Yep.", "Indeed.", "No problem."]

        # Distribution of messages to hit exactly 280
        # conv_id -> (member_usernames, list of phrases sent by users)
        distribution = [
            (conv_ab.id, ["alice", "bob"], alice_phrases, bob_phrases, 40),
            (conv_ac.id, ["alice", "charlie"], alice_phrases, charlie_phrases, 30),
            (conv_ad.id, ["alice", "david"], alice_phrases, david_phrases, 25),
            (conv_af.id, ["alice", "frank"], alice_phrases, frank_phrases, 20),
            (conv_ae.id, ["alice", "eva"], alice_phrases, eva_phrases, 20),
            (conv_ah.id, ["alice", "henry"], alice_phrases, henry_phrases, 20),
            (grp_dev.id, ["alice", "bob", "charlie", "david"], alice_phrases + bob_phrases, charlie_phrases + david_phrases, 50),
            (grp_book.id, ["eva", "frank", "grace", "henry"], eva_phrases + frank_phrases, grace_phrases + henry_phrases, 30),
            (grp_coffee.id, ["ivy", "jack", "karen", "leo"], generic_phrases, generic_phrases, 25),
            (grp_pm.id, ["mia", "nathan", "olivia", "alice", "bob"], generic_phrases, generic_phrases, 25)
        ]

        total_seeded = 0
        now = datetime.datetime.utcnow()
        all_messages = []

        for conv_id, members_list, set1, set2, count in distribution:
            # We will generate `count` messages for this conversation
            # To make it realistic, the timestamps will go backward from now
            conv_members = db.query(ConversationMember).filter(ConversationMember.conversation_id == conv_id).all()
            member_ids = [m.user_id for m in conv_members]

            for i in range(count):
                sender_username = members_list[i % len(members_list)]
                sender = u_map[sender_username]
                
                # Pick phrase
                phrases = set1 if i % 2 == 0 else set2
                phrase = phrases[i % len(phrases)]

                # Timestamp going backwards
                created_at = now - datetime.timedelta(minutes=(count - i) * 5 + (280 - total_seeded) * 2)

                msg = Message(
                    conversation_id=conv_id,
                    sender_id=sender.id,
                    content=f"{phrase} (#{i+1})",
                    created_at=created_at
                )
                db.add(msg)
                db.commit()
                db.refresh(msg)
                all_messages.append(msg)

                # For every other member in the conversation, create MessageStatus
                # To simulate unread messages, if this is one of the last few messages in the conversation, 
                # we set status to "delivered" or "sent" instead of "read" for other users.
                is_last_few = (i >= count - 3)
                
                for m_id in member_ids:
                    if m_id == sender.id:
                        continue
                    
                    # Last messages are delivered/sent to simulate unreads
                    if is_last_few:
                        status = "delivered" if i % 2 == 0 else "sent"
                    else:
                        status = "read"

                    db.add(MessageStatus(
                        message_id=msg.id,
                        user_id=m_id,
                        status=status,
                        updated_at=created_at + datetime.timedelta(seconds=30)
                    ))
                
                total_seeded += 1

        db.commit()
        # 7. Bonus data: replies, reactions, attachments, disappearing messages, and unread notifications
        reply_pairs = [
            (all_messages[8], all_messages[5]),
            (all_messages[22], all_messages[19]),
            (all_messages[63], all_messages[60]),
            (all_messages[122], all_messages[118]),
            (all_messages[204], all_messages[201]),
        ]
        for child, parent in reply_pairs:
            db.add(Reply(message_id=child.id, reply_to_message_id=parent.id))

        attachment_specs = [
            (all_messages[12], "wireframe.png", "https://images.unsplash.com/photo-1555421689-491a97ff2040?w=900", "image/png", 482112),
            (all_messages[73], "release-notes.pdf", "https://example.com/attachments/release-notes.pdf", "application/pdf", 188321),
            (all_messages[151], "book-notes.md", "https://example.com/attachments/book-notes.md", "text/markdown", 8192),
            (all_messages[236], "coffee-map.jpg", "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900", "image/jpeg", 392410),
        ]
        for msg, file_name, file_url, mime_type, file_size in attachment_specs:
            msg.message_type = "attachment"
            db.add(Attachment(
                message_id=msg.id,
                file_name=file_name,
                file_url=file_url,
                mime_type=mime_type,
                file_size=file_size,
            ))

        reaction_emojis = ["👍", "❤️", "😂", "🔥", "✅"]
        for idx, msg in enumerate(all_messages[10:70:6]):
            conv_members = db.query(ConversationMember).filter(ConversationMember.conversation_id == msg.conversation_id).all()
            reactor = next((m for m in conv_members if m.user_id != msg.sender_id), None)
            if reactor:
                db.add(MessageReaction(
                    message_id=msg.id,
                    user_id=reactor.user_id,
                    emoji=reaction_emojis[idx % len(reaction_emojis)],
                ))

        for msg in all_messages[-12:]:
            msg.disappears_at = msg.created_at + datetime.timedelta(days=1)

        for msg in all_messages[-20:]:
            conv_members = db.query(ConversationMember).filter(ConversationMember.conversation_id == msg.conversation_id).all()
            for member in conv_members:
                if member.user_id != msg.sender_id:
                    db.add(Notification(
                        user_id=member.user_id,
                        conversation_id=msg.conversation_id,
                        message_id=msg.id,
                        title="Unread message",
                        body=msg.content[:140],
                        is_read=False,
                    ))

        db.commit()
        print(f"Successfully seeded {total_seeded} messages in the database!")

    finally:
        db.close()

if __name__ == "__main__":
    seed_db()
