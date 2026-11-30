# CleanStream MVP — GitHub Pages + Supabase

Статический frontend без сборщика. Страницы используют Supabase Auth, Database и Storage. GitHub Pages обслуживает только интерфейс; WebRTC-видеопоток требует отдельного MediaMTX-сервера.

## Установка

1. Распакуй архив.
2. Загрузи **содержимое** папки `cleanstream` в корень GitHub-репозитория.
3. GitHub → Settings → Pages → Deploy from a branch → `main` → `/ (root)`.
4. В `assets/config.js` проверь URL и publishable key именно своего Supabase-проекта. Никогда не используй в браузере `service_role` или secret key.
5. В Supabase → Authentication → URL Configuration укажи Site URL своего GitHub Pages адреса и Redirect URL `https://USERNAME.github.io/**` (для project site — с путём репозитория).

## Чистые URL

Для GitHub Pages созданы directory routes с `index.html` внутри:

- `/` — каталог
- `/login/`, `/register/`
- `/profile/`, `/dashboard/`
- `/reset-password/`, `/update-password/`
- `/creator/?slug=channel-name`
- `/watch/?slug=channel-name`

Ссылки на главную ведут на корень сайта, а не на `index.html`. Старые `.html` адреса оставлены как редиректы на новые адреса. Для динамического адреса вида `/creator/channel-name/` потребуется серверный rewrite или отдельная генерация статических страниц; GitHub Pages не умеет создавать такую страницу автоматически для нового slug.

## Права Supabase для каталога и кабинета стримера

После SQL-настройки каталога убедись, что `authenticated` имеет не только SELECT, но и INSERT/UPDATE для создания и редактирования собственного профиля. Выполни один раз в SQL Editor:

```sql
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.creators TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.creators TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creators'
      AND policyname = 'creators_insert_own'
  ) THEN
    CREATE POLICY creators_insert_own ON public.creators
      FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creators'
      AND policyname = 'creators_update_own'
  ) THEN
    CREATE POLICY creators_update_own ON public.creators
      FOR UPDATE TO authenticated
      USING (user_id = auth.uid())
      WITH CHECK (user_id = auth.uid());
  END IF;
END $$;
```

Существующая политика SELECT должна разрешать `status = 'published'` для всех и собственные записи владельцу. RLS не отключай. Не добавляй публичный INSERT/UPDATE/DELETE.

## Вход и кабинет

Общие навигационные действия теперь читают Supabase session на каждой странице. В кабинете достаточно войти в аккаунт: предварительно менять тип аккаунта на «Стример» больше не требуется. Создание записи выполняется кнопкой «Сохранить профиль», публикация — отдельной кнопкой «Опубликовать». Сохранение черновика не добавляет профиль в публичный каталог.

## Ограничения, которые остаются

- Платежи и реальные подписки не подключены; цена — информационное поле.
- `account_type` — настройка интерфейса, а не система авторизации/ролей.
- WHIP-публикация из OBS и выдача авторских ключей не реализованы в этом frontend.
- Для просмотра нужен публичный HTTPS WHEP URL MediaMTX с корректными CORS и ICE/media ports.
- Удаление аккаунта заработает только после развёртывания Edge Function и настройки серверного секрета `SUPABASE_SERVICE_ROLE_KEY`.

## После обновления

Проверь: вход → профиль → кабинет → сохранить черновик → опубликовать → каталог → публичная страница. Если создание/публикация вернёт ошибку Supabase, сообщение теперь показывается в кабинете; проверь, что SQL-права выше применены и RLS policies существуют.
