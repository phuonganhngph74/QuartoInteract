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

local function starts_with(value, prefix)
  return value:sub(1, #prefix) == prefix
end

local function dirname(file_path)
  local stripped = file_path:gsub("\\", "/")
  return stripped:match("^(.*)/[^/]+$") or ""
end

local function get_lecture_base_dir()
  if PANDOC_STATE and PANDOC_STATE.input_files and PANDOC_STATE.input_files[1] then
    return dirname(PANDOC_STATE.input_files[1])
  end

  return "src/slides"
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
    join_paths(get_lecture_base_dir(), relative_path),
    relative_path,
  }

  for _, candidate_path in ipairs(candidate_paths) do
    if read_file(candidate_path) ~= nil then
      return candidate_path
    end
  end

  return candidate_paths[1]
end

local function load_json_file(file_path)
  local raw_content = read_file(file_path)

  if not raw_content then
    return nil
  end

  return pandoc.json.decode(raw_content)
end

local function get_authoring_mode(div)
  if div.attributes["authoring"] then
    return div.attributes["authoring"]
  end

  if div.attributes["src"] then
    return "file"
  end

  return "inline"
end

local function get_inline_json_payload(div)
  for _, block in ipairs(div.content) do
    if block.t == "CodeBlock" then
      return block.text
    end
  end

  return nil
end

local function resolve_source_json(div)
  local authoring_mode = get_authoring_mode(div)

  if authoring_mode == "inline" then
    local inline_json_payload = get_inline_json_payload(div)

    if not inline_json_payload then
      return nil, "No inline JSON payload was found in the authoring block.", nil
    end

    local decoded_payload = pandoc.json.decode(inline_json_payload)
    return decoded_payload, nil, get_lecture_base_dir()
  end

  local source_path = div.attributes["src"]

  if not source_path or source_path == "" then
    return nil, "No source path was provided for file-based authoring.", nil
  end

  local resolved_source_path = resolve_existing_path(
    get_lecture_base_dir(),
    source_path
  )
  local decoded_payload = load_json_file(resolved_source_path)

  if not decoded_payload then
    return nil, "Could not read the referenced JSON source file.", nil
  end

  return decoded_payload, nil, dirname(resolved_source_path)
end

local function normalize_activity_definition(activity_definition, activity_type, source_dir)
  if activity_type == "quiz" or activity_type == "poll" then
    return {
      activityId = activity_definition.activityId,
      activityType = activity_type,
      title = activity_definition.title,
      slideLabel = activity_definition.slideLabel or activity_definition.title,
      prompt = activity_definition.prompt,
      options = activity_definition.options or {},
      revealMode = activity_definition.revealMode or "teacher_controlled",
    }
  end

  return {
    activityId = activity_definition.activityId,
    activityType = "code",
    title = activity_definition.title,
    slideLabel = activity_definition.slideLabel or activity_definition.title,
    prompt = activity_definition.prompt,
    language = activity_definition.language or "java",
    starterFile = resolve_existing_path(
      source_dir or get_lecture_base_dir(),
      activity_definition.starterFile
    ),
    harnessFile = resolve_existing_path(
      source_dir or get_lecture_base_dir(),
      activity_definition.harnessFile
    ),
    testsFile = resolve_existing_path(
      source_dir or get_lecture_base_dir(),
      activity_definition.testsFile
    ),
    timeoutMs = activity_definition.timeoutMs or 4000,
    peerPreviewLimit = activity_definition.peerPreviewLimit or 2,
  }
end

local function assert_required_fields(activity_definition, activity_type)
  local required_common_fields = {
    "activityId",
    "title",
    "prompt",
  }

  for _, field_name in ipairs(required_common_fields) do
    if activity_definition[field_name] == nil then
      return false, string.format('Missing required field "%s".', field_name)
    end
  end

  if activity_type == "quiz" or activity_type == "poll" then
    if type(activity_definition.options) ~= "table" then
      return false, 'Missing required field "options".'
    end

    return true, nil
  end

  local required_code_fields = {
    "starterFile",
    "harnessFile",
    "testsFile",
  }

  for _, field_name in ipairs(required_code_fields) do
    if activity_definition[field_name] == nil then
      return false, string.format('Missing required field "%s".', field_name)
    end
  end

  return true, nil
end

local function render_choice_options(activity_id, activity_type, options)
  local html_fragments = {}

  for _, option_definition in ipairs(options or {}) do
    local option_value = escape_html(option_definition.value)
    local option_label = escape_html(option_definition.label)

    local answer_attribute =
      activity_type == "quiz" and "data-quiz-answer" or "data-poll-answer"

    table.insert(
      html_fragments,
      string.format(
        '<label class="qi-choice-option">' ..
          '<input type="radio" name="%s" value="%s" %s />' ..
          '<span><strong>%s.</strong> %s</span>' ..
        '</label>',
        escape_html(activity_id),
        option_value,
        answer_attribute,
        option_value,
        option_label
      )
    )
  end

  return table.concat(html_fragments, "\n")
end

local function render_quiz(activity_definition)
  return string.format(
    [[
<div
  class="qi-quiz"
  data-activity-id="%s"
  data-qi-activity-id="%s"
  data-qi-activity-type="quiz"
>
  <p><strong>Question:</strong> %s</p>

  <div class="qi-choice-list">
%s
  </div>

  <div class="qi-quiz-actions">
    <button type="button" data-quiz-submit>Submit answer</button>
  </div>

  <p data-quiz-status>No quiz answer submitted yet.</p>
  <div data-quiz-results hidden>
    Quiz results are hidden until the teacher reveals them.
  </div>
</div>]],
    escape_html(activity_definition.activityId),
    escape_html(activity_definition.activityId),
    escape_html(activity_definition.prompt),
    render_choice_options(
      activity_definition.activityId,
      "quiz",
      activity_definition.options
    )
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
  <p><strong>Poll:</strong> %s</p>

  <div class="qi-choice-list">
%s
  </div>

  <div class="qi-poll-actions">
    <button type="button" data-poll-submit>Submit response</button>
  </div>

  <p data-poll-status>No poll response submitted yet.</p>
</div>]],
    escape_html(activity_definition.activityId),
    escape_html(activity_definition.activityId),
    escape_html(activity_definition.prompt),
    render_choice_options(
      activity_definition.activityId,
      "poll",
      activity_definition.options
    )
  )
end

local function render_code(activity_definition)
  local starter_template = read_file(activity_definition.starterFile) or "// Starter file could not be loaded."

  return string.format(
    [[
<div
  class="qi-code-editor"
  data-activity-id="%s"
  data-qi-activity-id="%s"
  data-qi-activity-type="code"
>
  <p><strong>Task:</strong> %s</p>

  <pre data-code-starter-template hidden>%s</pre>

  <div data-code-editor-host></div>

  <div class="qi-code-editor-actions">
    <button type="button" data-code-run>Run</button>
    <button type="button" data-code-submit>Submit</button>
  </div>

  <p data-code-status>No code action triggered yet.</p>
  <pre data-code-output>Execution output will appear here.</pre>

  <section data-peer-solutions hidden>
    <p><strong>Peer solutions during Pair phase</strong></p>
    <pre data-peer-solutions-output>No peer submissions are available yet.</pre>
  </section>

  <section data-shared-submission hidden>
    <p><strong>Shared submission during Share phase</strong></p>
    <pre data-shared-submission-output>No shared submission is pinned.</pre>
  </section>
</div>]],
    escape_html(activity_definition.activityId),
    escape_html(activity_definition.activityId),
    escape_html(activity_definition.prompt),
    escape_html(starter_template)
  )
end

local function build_runtime_markup(activity_definition)
  if activity_definition.activityType == "quiz" then
    return render_quiz(activity_definition)
  end

  if activity_definition.activityType == "poll" then
    return render_poll(activity_definition)
  end

  if activity_definition.activityType == "code" then
    return render_code(activity_definition)
  end

  return nil
end

local function register_resolved_activity(activity_definition)
  if seen_activity_ids[activity_definition.activityId] then
    io.stderr:write(
      string.format(
        '[QuartoInteract] Duplicate activity ID "%s" detected during Lua-filter manifest generation.\n',
        activity_definition.activityId
      )
    )
    return
  end

  seen_activity_ids[activity_definition.activityId] = true
  table.insert(resolved_activities, activity_definition)
end

function Div(div)
  local requested_type = nil

  if has_class(div, "qi-quiz-author") then
    requested_type = "quiz"
  elseif has_class(div, "qi-poll-author") then
    requested_type = "poll"
  elseif has_class(div, "qi-code-author") then
    requested_type = "code"
  else
    return nil
  end

  local source_payload, load_error, source_dir = resolve_source_json(div)

  if not source_payload then
    io.stderr:write(
      string.format("[QuartoInteract] %s\n", load_error or "Unknown authoring load error.")
    )
    return div
  end

  local is_valid, validation_error = assert_required_fields(
    source_payload,
    requested_type
  )

  if not is_valid then
    io.stderr:write(
      string.format(
        '[QuartoInteract] Invalid %s activity definition: %s\n',
        requested_type,
        validation_error or "Unknown validation error."
      )
    )
    return div
  end

  local resolved_definition = normalize_activity_definition(
    source_payload,
    requested_type,
    source_dir
  )

  register_resolved_activity(resolved_definition)

  local runtime_markup = build_runtime_markup(resolved_definition)

  if not runtime_markup then
    return div
  end

  return pandoc.RawBlock("html", runtime_markup)
end

function Pandoc(doc)
  os.execute("mkdir -p generated")

  local manifest_document = {
    generatedAt = os.time(),
    activities = resolved_activities,
  }

  local encoded_manifest = pandoc.json.encode(manifest_document)
  local was_written = write_file("generated/activity-manifest.json", encoded_manifest)

  if not was_written then
    io.stderr:write("[QuartoInteract] Failed to write generated/activity-manifest.json\n")
  end

  return doc
end
