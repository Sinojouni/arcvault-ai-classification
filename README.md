# ArcVault AI Ticket Classification

An automated support ticket classification workflow using AI to categorize and prioritize incoming tickets.

## Project Overview

This project implements an AI-powered ticket classification system that:
- Classifies support tickets into categories (Bug Report, Feature Request, Billing Issue, Technical Question, Incident/Outage)
- Assigns priority levels (Low, Medium, High)
- Processes tickets through an automated workflow

## Files

| File | Description |
|------|-------------|
| `AI Classification Prompt.txt` | GPT-4o-mini prompt template with JSON schema for structured ticket classification |
| `JScode.js` | JavaScript code for processing and transforming ticket data |
| `Workflow.json` | Automation workflow configuration |
| `arcvault_output_records.json` | Sample output records from the classification pipeline |
| `arcvault_output_records(test_2).json` | Secondary test output records |
| `Prompt Documentation.docx` | Detailed documentation for the AI prompt |
| `Technical Design Document.docx` | Technical design and architecture documentation |
| `screenshots/` | Visual output screenshots from test runs |

## How It Works

1. Incoming support tickets are fed into the workflow
2. The AI classification prompt (GPT-4o-mini) analyzes each ticket
3. Tickets are assigned a **category** and **priority** based on their content
4. Results are output as structured JSON records

## Output Format

Each classified ticket follows this structure:

```json
{
  "category": "Bug Report | Feature Request | Billing Issue | Technical Question | Incident/Outage",
  "priority": "Low | Medium | High"
}
```
