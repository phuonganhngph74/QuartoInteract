local resolved_activities = {}
local seen_activity_ids = {}

local function read_file(file_path)
  local file_handle = io.open(file_path, "r")
  if not file_handle then
    return nil
  end

  local file_content = file_handle:read("*a")
  file_handle:close()
  return file_content
end

local function write_file(file_path, file_content)
  local file_handle = io.open(file_path, "w")
  if not file_handle then
    return false
  end

  file_handle:write(file_content)
  file_handle:close()
  return true
end

local function has_class(element, expected_class)
  for _, class_name in ipairs(element.classes) do
    if class_name == expected_class then
      return true
    end
  end

  return false
end

local function starts_with(value, prefix)
  return value:sub(1, #prefix) == prefix
end

local function dirname(file_path)
  local stripped = file_path:gsub("\\", "/")
  return stripped:match("^(.*)/[^/]+$") or ""
end

local function join_paths(base_path, relative_path)
  if relative_path == nil or relative_path == "" then
    return base_path
  end

  if starts_with(relative_path, "src/") or starts_with(relative_path, "generated/") then
    return relative_path
  end

  if base_path == "" then
    return relative_path
  end

  return (base_path .. "/" .. relative_path):gsub("//+", "/")
end

local function resolve_existing_path(base_path, relative_path)
  local candidate_paths = {
    join_paths(base_path, relative_path),
    join_paths("src/lessons/lesson-01", relative_path),
    relative_path,
  }

  for _, candidate_path in ipairs(candidate_paths) do
    if read_file(candidate_path) ~= nil then
      return candidate_path
    end
  end

  return candidate_paths[1]
end

local function escape_html(value)
  if value == nil then
    return ""
  end

  local escaped = tostring(value)
  escaped = escaped:gsub("&", "&amp;")
  escaped = escaped:gsub("<", "&lt;")
  escaped = escaped:gsub(">", "&gt;")
  escaped = escaped:gsub('"', "&quot;")
  return escaped
end

local function trim(value)
  if value == nil then
    return ""
  end

  return tostring(value):gsub("^%s+", ""):gsub("%s+$", "")
end

local function load_json_file(file_path)
  local raw_content = read_file(file_path)

  if not raw_content then
    return nil
  end

  return pandoc.json.decode(raw_content)
end

local input_file_path = PANDOC_STATE.input_files[1] or ""
local lesson_dir = dirname(input_file_path)
local lesson_config_path = resolve_existing_path(lesson_dir, "lesson.json")
local lesson_config = load_json_file(lesson_config_path) or { lessonId = "lesson-01" }
local filter_messages_path = "docs/filters/quartointeract-activities.messages.json"
local filter_messages = load_json_file(filter_messages_path) or {}
local quiz_messages = filter_messages.quiz or {}
local poll_messages = filter_messages.poll or {}
local code_messages = filter_messages.code or {}

local function register_resolved_activity(activity_definition)
  if seen_activity_ids[activity_definition.activityId] then
    io.stderr:write(
      string.format(
        '[QuartoInteract] Duplicate activity ID "%s" detected during manifest generation.\n',
        activity_definition.activityId
      )
    )
    return
  end

  seen_activity_ids[activity_definition.activityId] = true
  table.insert(resolved_activities, activity_definition)
end

local function render_choice_options(activity_id, activity_type, options)
  local html_fragments = {}

  for _, option_definition in ipairs(options or {}) do
    local option_value = escape_html(option_definition.value)
    local option_html = option_definition.html
      and option_definition.html
      or string.format("<p>%s</p>", escape_html(option_definition.label))
    local answer_attribute =
      activity_type == "quiz" and "data-quiz-answer" or "data-poll-answer"

    table.insert(
      html_fragments,
      string.format(
        '<label class="qi-choice-option">' ..
          '<input type="radio" name="%s" value="%s" %s />' ..
          '<div class="qi-choice-option-copy">' ..
            '<strong class="qi-choice-option-letter">%s.</strong>' ..
            '<div class="qi-choice-option-content">%s</div>' ..
          '</div>' ..
        '</label>',
        escape_html(activity_id),
        option_value,
        answer_attribute,
        option_value,
        option_html
      )
    )
  end

  return table.concat(html_fragments, "\n")
end

local function render_activity_prompt(activity_definition, label_text)
  if activity_definition.promptHtml and activity_definition.promptHtml ~= "" then
    return string.format(
      [[
  <div class="qi-activity-prompt">
    <p class="qi-activity-prompt-label"><strong>%s</strong></p>
    %s
  </div>]],
      escape_html(label_text),
      activity_definition.promptHtml
    )
  end

  return string.format(
    [[
  <p><strong>%s</strong> %s</p>]],
    escape_html(label_text),
    escape_html(activity_definition.prompt)
  )
end

local function render_context_code(activity_definition)
  if not activity_definition.contextCode or activity_definition.contextCode == "" then
    return ""
  end

  return string.format(
    [[
  <div
    class="qi-activity-context-code"
    data-qi-context-code-host
    data-qi-context-language="%s"
    data-qi-context-code="%s"
  ></div>]],
    escape_html(activity_definition.contextCodeLanguage or "java"),
    escape_html(activity_definition.contextCode)
  )
end

local function render_quiz(activity_definition)
  return string.format(
    [[
<div
  class="qi-quiz"
  data-activity-id="%s"
  data-qi-activity-id="%s"
  data-qi-activity-type="quiz"
  data-correct-answer="%s"
>
%s
%s

  <div class="qi-choice-list">
%s
  </div>

  <div class="qi-quiz-actions">
    <button type="button" data-quiz-submit data-quiz-resubmit-label="%s">%s</button>
  </div>

  <p data-quiz-status>%s</p>
  <div data-quiz-results hidden>
    %s
  </div>
</div>]],
    escape_html(activity_definition.activityId),
    escape_html(activity_definition.activityId),
    escape_html(activity_definition.correctAnswer),
    render_activity_prompt(activity_definition, quiz_messages.questionLabel or "Question:"),
    render_context_code(activity_definition),
    render_choice_options(activity_definition.activityId, "quiz", activity_definition.options),
    escape_html(quiz_messages.resubmit or "Resubmit answer"),
    escape_html(quiz_messages.submit or "Submit answer"),
    escape_html(quiz_messages.status or "No quiz answer submitted yet."),
    escape_html(
      quiz_messages.resultsHidden or "Quiz results are hidden until the teacher reveals them."
    )
  )
end

local function render_teacher_quiz_slide(activity_definition)
  return string.format(
    [[
<div
  class="qi-teacher-only-slide"
  data-teacher-slide-title="%s"
  data-teacher-slide-kind="quiz-chart"
  data-qi-activity-id="%s"
>
  <div data-teacher-quiz-chart>
    %s
  </div>
</div>]],
    escape_html(activity_definition.title .. " · Quiz chart"),
    escape_html(activity_definition.activityId),
    escape_html(quiz_messages.resultsHidden or "Quiz results are hidden until the teacher reveals them.")
  )
end

local function render_poll(activity_definition)
  return string.format(
    [[
<div
  class="qi-poll"
  data-activity-id="%s"
  data-qi-activity-id="%s"
  data-qi-activity-type="poll"
>
%s
%s

  <div class="qi-choice-list">
%s
  </div>

  <div class="qi-poll-actions">
    <button type="button" data-poll-submit data-poll-resubmit-label="%s">%s</button>
  </div>

  <p data-poll-status>%s</p>
</div>]],
    escape_html(activity_definition.activityId),
    escape_html(activity_definition.activityId),
    render_activity_prompt(activity_definition, poll_messages.promptLabel or "Poll:"),
    render_context_code(activity_definition),
    render_choice_options(activity_definition.activityId, "poll", activity_definition.options),
    escape_html(poll_messages.resubmit or "Resubmit response"),
    escape_html(poll_messages.submit or "Submit response"),
    escape_html(poll_messages.status or "No poll response submitted yet.")
  )
end

local function render_teacher_poll_slide(activity_definition)
  return string.format(
    [[
<div
  class="qi-teacher-only-slide"
  data-teacher-slide-title="%s"
  data-teacher-slide-kind="poll-chart"
  data-qi-activity-id="%s"
>
  <div data-teacher-poll-chart>
    %s
  </div>
</div>]],
    escape_html(activity_definition.title .. " · Poll chart"),
    escape_html(activity_definition.activityId),
    escape_html(poll_messages.teacherWaiting or "Waiting for live poll data...")
  )
end

local function render_code(activity_definition)
  local starter_template = read_file(activity_definition.starterFile)
    or code_messages.starterLoadFailed
    or "// Starter file could not be loaded."

  return string.format(
    [[
<div
  class="qi-code-editor"
  data-prevent-swipe="true"
  data-activity-id="%s"
  data-qi-activity-id="%s"
  data-qi-activity-type="code"
>
  <p><strong>%s</strong> %s</p>

  <pre data-code-starter-template hidden>%s</pre>

  <div data-code-editor-host></div>

  <div class="qi-code-editor-actions">
    <button type="button" data-code-run>%s</button>
    <button type="button" data-code-submit data-code-resubmit-label="%s">%s</button>
  </div>

  <p data-code-status>%s</p>
  <pre data-code-output>%s</pre>

  <div data-peer-solutions hidden>
    <p><strong>%s</strong></p>
    <pre data-peer-solutions-output>%s</pre>
  </div>

  <div data-shared-submission hidden>
    <p><strong>%s</strong></p>
    <pre data-shared-submission-output>%s</pre>
  </div>
</div>]],
    escape_html(activity_definition.activityId),
    escape_html(activity_definition.activityId),
    escape_html(code_messages.taskLabel or "Task:"),
    escape_html(activity_definition.prompt),
    escape_html(starter_template),
    escape_html(code_messages.run or "Run"),
    escape_html(code_messages.resubmit or "Resubmit"),
    escape_html(code_messages.submit or "Submit"),
    escape_html(code_messages.status or "No code action triggered yet."),
    escape_html(code_messages.outputPlaceholder or "Execution output will appear here."),
    escape_html(code_messages.peerSolutionsTitle or "Peer solutions during Pair phase"),
    escape_html(code_messages.peerSolutionsEmpty or "No peer submissions are available yet."),
    escape_html(code_messages.sharedSubmissionTitle or "Shared submission during Share phase"),
    escape_html(code_messages.sharedSubmissionEmpty or "No shared submission is pinned.")
  )
end

local function render_teacher_code_slide(activity_definition)
  return string.format(
    [[
<div
  class="qi-teacher-only-slide"
  data-teacher-slide-title="%s"
  data-teacher-slide-kind="pinned-code"
  data-qi-activity-id="%s"
>
  <pre data-teacher-pinned-code-output>%s</pre>
</div>]],
    escape_html(activity_definition.title .. " · Share slide"),
    escape_html(activity_definition.activityId),
    escape_html(code_messages.teacherPinnedEmpty or "No pinned submission yet.")
  )
end

local function resolve_file_based_definition(div, expected_type)
  local source_path = div.attributes["src"]

  if not source_path or source_path == "" then
    io.stderr:write("[QuartoInteract] Missing src attribute in authoring block.\n")
    return nil
  end

  local resolved_source_path = resolve_existing_path(lesson_dir, source_path)
  local source_dir = dirname(resolved_source_path)
  local source_payload = load_json_file(resolved_source_path)

  if not source_payload then
    io.stderr:write(
      string.format(
        '[QuartoInteract] Could not read source file "%s".\n',
        resolved_source_path
      )
    )
    return nil
  end

  if expected_type == "code" then
    return {
      activityId = source_payload.activityId,
      activityType = "code",
      title = source_payload.title,
      slideLabel = source_payload.slideLabel or source_payload.title,
      prompt = source_payload.prompt,
      contextCode = source_payload.contextCode,
      contextCodeLanguage = source_payload.contextCodeLanguage or "java",
      language = source_payload.language or "java",
      starterFile = join_paths(source_dir, source_payload.starterFile),
      harnessFile = join_paths(source_dir, source_payload.harnessFile),
      timeoutMs = source_payload.timeoutMs or 4000,
      peerPreviewLimit = source_payload.peerPreviewLimit or 2
    }
  end

  if expected_type == "quiz" then
    return {
      activityId = source_payload.activityId,
      activityType = "quiz",
      title = source_payload.title,
      slideLabel = source_payload.slideLabel or source_payload.title,
      prompt = source_payload.prompt,
      contextCode = source_payload.contextCode,
      contextCodeLanguage = source_payload.contextCodeLanguage or "java",
      revealMode = source_payload.revealMode or "teacher_controlled",
      correctAnswer = source_payload.correctAnswer,
      options = source_payload.options or {}
    }
  end

  return {
    activityId = source_payload.activityId,
    activityType = "poll",
    title = source_payload.title,
    slideLabel = source_payload.slideLabel or source_payload.title,
    prompt = source_payload.prompt,
    contextCode = source_payload.contextCode,
    contextCodeLanguage = source_payload.contextCodeLanguage or "java",
    options = source_payload.options or {}
  }
end

local function stringify_blocks(blocks)
  local fragments = {}

  for _, block in ipairs(blocks or {}) do
    local block_text = trim(pandoc.utils.stringify(block))

    if block_text ~= "" then
      table.insert(fragments, block_text)
    end
  end

  return table.concat(fragments, " ")
end

local function render_blocks_to_html(blocks)
  if not blocks or #blocks == 0 then
    return ""
  end

  local rendered = pandoc.write(pandoc.Pandoc(blocks), "html")
  return trim(rendered)
end

local function option_letter_for_index(index)
  return string.char(string.byte("A") + index - 1)
end

local function strip_choice_prefix(text, index)
  local expected_letter = option_letter_for_index(index)
  local normalized = trim(text)

  normalized = normalized:gsub("^" .. expected_letter .. "[%.%)%:]%s*", "")
  normalized = normalized:gsub("^" .. expected_letter .. "%s+", "")

  return trim(normalized)
end

local function extract_option_html_and_label(item_blocks, index)
  local option_html = render_blocks_to_html(item_blocks)
  local option_label = strip_choice_prefix(stringify_blocks(item_blocks), index)

  if option_label == "" then
    option_label = option_letter_for_index(index)
  end

  return option_html, option_label
end

local function resolve_markdown_authored_definition(div, expected_type)
  local activity_id = div.identifier or div.attributes["id"]
  local title = div.attributes["title"]

  if not activity_id or activity_id == "" then
    io.stderr:write("[QuartoInteract] Markdown-authored activity is missing an id.\n")
    return nil
  end

  if not title or title == "" then
    io.stderr:write(
      string.format(
        '[QuartoInteract] Markdown-authored activity "%s" is missing a title attribute.\n',
        activity_id
      )
    )
    return nil
  end

  if #div.content == 0 then
    io.stderr:write(
      string.format(
        '[QuartoInteract] Markdown-authored activity "%s" has no content.\n',
        activity_id
      )
    )
    return nil
  end

  local options_block = div.content[#div.content]

  if not options_block or options_block.t ~= "BulletList" then
    io.stderr:write(
      string.format(
        '[QuartoInteract] Markdown-authored activity "%s" must end with a bullet list of options.\n',
        activity_id
      )
    )
    return nil
  end

  local prompt_blocks = {}

  for index = 1, #div.content - 1 do
    table.insert(prompt_blocks, div.content[index])
  end

  local options = {}

  for index, item_blocks in ipairs(options_block.content) do
    local option_value = option_letter_for_index(index)
    local option_html, option_label = extract_option_html_and_label(item_blocks, index)

    table.insert(options, {
      value = option_value,
      label = option_label,
      html = option_html
    })
  end

  local shared_definition = {
    activityId = activity_id,
    activityType = expected_type,
    title = title,
    slideLabel = div.attributes["slide-label"] or title,
    prompt = stringify_blocks(prompt_blocks),
    promptHtml = render_blocks_to_html(prompt_blocks),
    options = options
  }

  if expected_type == "quiz" then
    local correct_answer = div.attributes["correct"]

    if not correct_answer or correct_answer == "" then
      io.stderr:write(
        string.format(
          '[QuartoInteract] Markdown-authored quiz "%s" is missing a correct attribute.\n',
          activity_id
        )
      )
      return nil
    end

    shared_definition.revealMode = "teacher_controlled"
    shared_definition.correctAnswer = correct_answer
  end

  return shared_definition
end

function Div(div)
  local requested_type = nil
  local resolved_definition = nil

  if has_class(div, "qi-quiz-author") then
    requested_type = "quiz"
    resolved_definition = resolve_file_based_definition(div, requested_type)
  elseif has_class(div, "qi-quiz") then
    requested_type = "quiz"
    resolved_definition = resolve_markdown_authored_definition(div, requested_type)
  elseif has_class(div, "qi-poll-author") then
    requested_type = "poll"
    resolved_definition = resolve_file_based_definition(div, requested_type)
  elseif has_class(div, "qi-poll") then
    requested_type = "poll"
    resolved_definition = resolve_markdown_authored_definition(div, requested_type)
  elseif has_class(div, "qi-code-author") then
    requested_type = "code"
    resolved_definition = resolve_file_based_definition(div, requested_type)
  else
    return nil
  end

  if not resolved_definition then
    return div
  end

  register_resolved_activity(resolved_definition)

  if requested_type == "quiz" then
    return {
      pandoc.RawBlock("html", render_quiz(resolved_definition)),
      pandoc.RawBlock("html", render_teacher_quiz_slide(resolved_definition))
    }
  end

  if requested_type == "poll" then
    return {
      pandoc.RawBlock("html", render_poll(resolved_definition)),
      pandoc.RawBlock("html", render_teacher_poll_slide(resolved_definition))
    }
  end

  return {
    pandoc.RawBlock("html", render_code(resolved_definition)),
    pandoc.RawBlock("html", render_teacher_code_slide(resolved_definition))
  }
end

function Pandoc(doc)
  local rebuilt_blocks = {}

  for _, block in ipairs(doc.blocks) do
    if block.t == "RawBlock" and block.format == "html" then
      local teacher_slide_title =
        block.text:match('data%-teacher%-slide%-title="([^"]+)"')

      if teacher_slide_title then
        table.insert(rebuilt_blocks, pandoc.Header(2, teacher_slide_title))
      end
    end

    table.insert(rebuilt_blocks, block)
  end

  doc.blocks = rebuilt_blocks

  os.execute("mkdir -p generated")
  os.execute(string.format("mkdir -p generated/lessons/%s", lesson_config.lessonId))
  os.execute(string.format("mkdir -p ../../generated/lessons/%s", lesson_config.lessonId))
  os.execute(string.format("mkdir -p ../../../generated/lessons/%s", lesson_config.lessonId))

  local manifest_document = {
    lessonId = lesson_config.lessonId,
    generatedAt = os.time(),
    activities = resolved_activities
  }

  local encoded_manifest = pandoc.json.encode(manifest_document)
  local manifest_path = string.format(
    "generated/lessons/%s/activity-manifest.json",
    lesson_config.lessonId
  )
  local project_root_manifest_path = string.format(
    "../../generated/lessons/%s/activity-manifest.json",
    lesson_config.lessonId
  )
  local lesson_project_root_manifest_path = string.format(
    "../../../generated/lessons/%s/activity-manifest.json",
    lesson_config.lessonId
  )

  local was_written = write_file(manifest_path, encoded_manifest)
  local was_written_to_project_root =
    write_file(project_root_manifest_path, encoded_manifest)
  local was_written_to_lesson_project_root =
    write_file(lesson_project_root_manifest_path, encoded_manifest)

  if
    not was_written and
    not was_written_to_project_root and
    not was_written_to_lesson_project_root
  then
    io.stderr:write(
      string.format(
        '[QuartoInteract] Failed to write manifest for lesson "%s"\n',
        lesson_config.lessonId
      )
    )
  end

  return doc
end
