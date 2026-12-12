# 심사 정보 · 앱 개인정보 설문 답안

## 1. 앱 심사 정보 (App Review Information)

### 로그인 정보 (2026-12-12 반려 2.1(a) 대응 — 심사용 계정 필수)
- "로그인 필요" **체크**
- 사용자 이름: `appreview@candid-feed.com`
- 암호: `secrets.local.env` 의 `REVIEW_PASSWORD` (git 에 올리지 않음)
- 이 계정에는 친구 3명(Mina·Jun·Sora), 승인된 사진·여러 장 게시물·투표, 승인 대기 사진 2장, 댓글·답글·좋아요, 비공개 그룹(Weekend Walks), 영상 2개, 공개 그룹(Nature Walks Club: 사진 5·영상 2, 심사 계정은 미가입), 답할 질문 1개, Mina 피드의 투표, Book Club 그룹 초대 대기, 스티커가 미리 채워져 있음
- 첫 로그인 때 약관 동의 화면이 나오도록 약관 동의 기록은 비워 둠

### 연락처
- 이름: MYUNGHAN YANG(심사 연락용, 공개 안 됨) · 이메일: contact@candid-feed.com · 전화: (본인 번호)

### 메모 (영어로 붙여넣기)
```
DEMO ACCOUNT
On the first screen, tap "Log in with email" (below the Apple/Google/Kakao buttons) and enter the user name and password provided in App Review Information. The account is pre-populated: 3 friends (Mina, Jun, Sora), approved photo and video posts (including a multi-photo post and a poll), 2 photos waiting for approval, comments, replies, likes, and a private group album ("Weekend Walks"). A public group ("Nature Walks Club", search "nature") has photos and videos; the demo account is not a member yet, so you can try joining it. There is also a question from Sora waiting for your answer (Inbox), a poll you can vote on in Mina's feed, and a pending invite to the private group "Book Club" (shown on your own feed). On first sign-in, the Terms of Service screen appears and must be accepted.

WHAT THE APP DOES
Friends send photos to each other's feeds and the feed owner approves which photos appear. Friends can also share group albums. There is no direct messaging/chat; people talk through comments and replies on posts.

WHERE TO FIND FEATURES
- Home ("Candids"): friends and groups orbit around you; tap one to view their recent photos full screen.
- Home -> "My friends & groups": your friends and the group "Weekend Walks".
- Approve photos: open your own feed -> Inbox tab -> Approve. The bell shows notifications (new photos, comments, mentions).
- Send a photo to a friend: open Mina's feed -> "Fill Mina's feed".
- Groups: open "Weekend Walks" to view or add photos; "Create group" makes a new one.
- Comments: open any post -> comment icon. Reply, @mention, like and edit/delete your own.
- Easter egg: a small dot character sometimes floats across the screen for a few seconds; tap it to catch it. It is just for fun (no purchases, no rewards).

USER-GENERATED CONTENT SAFEGUARDS (1.2)
- Terms of Service with zero tolerance must be accepted before use: https://candid-feed.com/terms
- Text with profanity/hate/sexual words is blocked on the app and server.
- Any post's "..." menu -> Hide this post / Report / Block [name]. Comments: "..." -> Report.
- Reporting hides the content for the reporter immediately; 3 reports hide it for everyone.
- The developer reviews reports within 24 hours in an internal admin tool (visible only to developer accounts), removes content and suspends users.
- Contact: Menu (top right) -> "Contact & report" (contact@candid-feed.com).
- Account deletion: Menu -> "Delete account".

ADS
Google AdMob native ads appear between photos in Candids, labeled "Ad", with the AdChoices icon. A small banner may appear above a photo in Candids. Inappropriate ads can be reported in Menu -> "Contact & report" -> "Report an inappropriate ad".

PERMISSIONS
Photos (to pick photos to send; limited access and the system picker are supported), Camera and Microphone (to take a photo/video; photos work without the microphone), Notifications (optional), App Tracking Transparency (optional; non-personalized ads if declined).

Tested on iPhone 17 Pro Max (iOS 26) and iPad Air 11-inch (M3) simulator.
Support: https://candid-feed.com/support
```

## 2. 앱 개인정보 (App Privacy) 설문 답안

**데이터를 수집합니까?** → 예

| 데이터 유형 | 항목 | 사용 목적 | 사용자와 연결 | 추적에 사용 |
|---|---|---|---|---|
| 연락처 정보 | 이름, 이메일 주소 | 앱 기능 | 예 | 아니요 |
| 사용자 콘텐츠 | 사진 또는 비디오 | 앱 기능 | 예 | 아니요 |
| 사용자 콘텐츠 | 기타 사용자 콘텐츠(한마디·댓글·투표·스티커) | 앱 기능 | 예 | 아니요 |
| 식별자 | 사용자 ID | 앱 기능 | 예 | 아니요 |
| 식별자 | 기기 ID(광고 식별자, 추적을 허용한 경우) | 제3자 광고 | 예 | **예** |
| 사용 데이터 | 제품 상호작용(좋아요·본 사진) | 앱 기능 | 예 | 아니요 |
| 사용 데이터 | 광고 데이터(광고 노출·클릭) | 제3자 광고 | 예 | **예** |
| 진단 | 충돌 데이터·성능 데이터(AdMob SDK 가 수집) | 제3자 광고 | 아니요 | 아니요 |

- **"추적" 질문**: 예 — 사용자가 추적을 허용하면 광고 식별자로 맞춤 광고(AdMob). 앱이 추적 허용을 묻는 창(ATT)을 띄우므로 이 답과 맞아야 함
- 위치, 연락처(주소록), 건강, 금융, 검색 기록, 민감 정보 → 수집 안 함
- 참고: AdMob 의 공식 안내(Google "App Store 데이터 공개")와 다르면 그쪽을 따르기

## 3. 그 밖에 입력할 것
- 수출 규정: 빌드에 "암호화 사용 안 함(표준 HTTPS 만)"으로 이미 설정됨 → 따로 묻지 않음
- 광고 식별자(IDFA) 사용 여부 질문이 나오면: 예 · 앱 내 광고 제공
- 연령 등급 설문: 사용자 생성 콘텐츠 "예", 무제한 웹 접근 "아니요", 나머지 "없음"
