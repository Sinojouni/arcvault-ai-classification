// Grab the original input data safely from the normalization layer 
const original = $('Normalize Input').first().json || { raw_message: "Unknown", message_id: "Unknown", source: "Unknown" };
const rawMessageStr = (original.raw_message || "").toLowerCase();

try {
  // Step 1: Parse LLM Output 
  const raw = $json.choices[0].message.content;
  const llm = JSON.parse(raw);

  // Define allowed schemas to protect downstream systems 
  const allowedCategories = ["Bug Report", "Feature Request", "Billing Issue", "Technical Question", "Incident/Outage"];
  const allowedPriorities = ["Low", "Medium", "High"];

  let destination_queue = "Human-Review";
  let escalation_flag = false;
  let escalation_reason = null;

  // --- Defensive Validation ---
  // If the LLM returns values not in our allowed list, force escalation to human review 
  if (!allowedCategories.includes(llm.category) || !allowedPriorities.includes(llm.priority)) {
    throw new Error(`Invalid AI Output: Received category "${llm.category}" or priority "${llm.priority}"`);
  }

  // Step 2: Routing Decision 
  switch (llm.category) {
    case "Bug Report": destination_queue = "Engineering"; break;
    case "Billing Issue": destination_queue = "Billing"; break;
    case "Feature Request": destination_queue = "Product"; break;
    case "Technical Question": destination_queue = "IT-Security"; break;
    case "Incident/Outage": 
      destination_queue = "Human-Review";
      escalation_flag = true;
      escalation_reason = "Incident/Outage requires human review";
      break;
    default:
      destination_queue = "Human-Review";
      escalation_flag = true;
      escalation_reason = "Unknown category";
  }

  // Step 3: Confidence Check 
  let confidence = Number(llm.confidence_score ?? 0);
  // Standardize decimal confidence (0.85 -> 85) to avoid false-escalation logic errors 
  if (confidence <= 1 && confidence > 0) {
    confidence = confidence * 100;
  }
  if (confidence < 70) {
    escalation_flag = true;
    escalation_reason = "Low confidence classification";
    destination_queue = "Human-Review";
  }

  // Step 4: Keyword Outage Flags (Heuristics) 
  // Manual override for critical keywords to ensure safety regardless of AI classification 
  if (
    rawMessageStr.includes("outage") ||
    rawMessageStr.includes("down for all users") ||
    rawMessageStr.includes("multiple users affected") ||
    rawMessageStr.includes("stopped loading")
  ) {
    escalation_flag = true;
    escalation_reason = "Service disruption / outage signal";
    destination_queue = "Human-Review";
  }

  // Step 5: Billing Discrepancy Safe Check 
  const ids = llm.identifiers || {};
  const charged = ids?.charged_amount != null ? Number(ids.charged_amount) : null;
  const expected = ids?.expected_amount != null ? Number(ids.expected_amount) : null;

  // Escalate billing issues if the discrepancy exceeds $500 
  if (llm.category === "Billing Issue" && charged !== null && expected !== null && Math.abs(charged - expected) > 500) {
    escalation_flag = true;
    escalation_reason = "Billing discrepancy over $500";
    destination_queue = "Human-Review";
  }

  // Step 6: Successful Output 
  return [{
    json: {
      message_id: original.message_id,
      source: original.source,
      raw_message: original.raw_message,
      category: llm.category,
      priority: llm.priority,
      confidence_score: confidence,
      core_issue: llm.core_issue,
      identifiers: ids,
      urgency_signal: llm.urgency_signal,
      destination_queue,
      escalation_flag,
      escalation_reason,
      human_summary: llm.human_summary
    }
  }];

} catch (error) {
  // THE FAILURE PATH: Prevents workflow crashes if AI API fails 
  return [{
    json: {
      message_id: original.message_id || "unknown",
      source: original.source || "unknown",
      raw_message: original.raw_message || "unknown",
      category: "Technical Question", // Fallback that adheres to the defined schema 
      priority: "High",
      confidence_score: 0,
      core_issue: "System Error: Failed to process via AI.",
      identifiers: {},
      urgency_signal: "High",
      destination_queue: "Human-Review",
      escalation_flag: true,
      escalation_reason: `System Error: ${error.message}; fallback category applied`,
      human_summary: "Automated triage failed. Manual review required."
    }
  }];
}