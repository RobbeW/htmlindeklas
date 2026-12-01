"""Short learner feedback grounded in the saved rubric evidence."""


STRENGTHS = {
    "steps": "Je zet minstens drie bereidingsstappen in een genummerde lijst. Zo is de volgorde zichtbaar.",
    "ingredients": "Je groepeert minstens drie ingrediënten in één lijst. Zo ziet je klasgenoot snel wat nodig is.",
    "headings": "Je gebruikt een hoofdkop en een tussenkop. Die helpen je klasgenoot de pagina te scannen.",
    "intro": "Je geeft je recept een inleiding in een aparte alinea.",
    "image_alt": "Je gaf je afbeelding een alt-tekst. Een lezer kan die tekst gebruiken als het beeld niet zichtbaar is.",
    "tab_title": "Je gaf je browsertab een titel.",
    "image_source": "Je hebt een bron ingevuld voor je afbeelding.",
}

NEXT_STEPS = {
    "document": "Controleer je basisstructuur. Zet de doctype bovenaan en open en sluit html, head en body.",
    "tab_title": "Schrijf in de head een titel tussen <title> en </title> die bij je gerecht past.",
    "headings": "Geef je gerecht een hoofdkop met <h1> en gebruik <h2> boven een deel van je recept.",
    "intro": "Schrijf één zin over je gerecht in een alinea met <p>.",
    "image_source": "Kies een lesafbeelding en vul het pad in bij src op je <img>-tag.",
    "image_alt": "Vul alt in op je <img>-tag. Beschrijf in enkele woorden wat je klasgenoot op de afbeelding zou zien.",
    "ingredients": "Zet minstens drie ingrediënten elk in een eigen <li> direct in één <ul>.",
    "steps": "Zet minstens drie bereidingsstappen elk in een eigen <li> direct in één <ol>.",
    "syntax_review": "Controleer of je tags correct openen, sluiten en in elkaar staan. Begin bij de eerste syntaxmelding.",
    "structure_quality": "Lees je tussenkoppen zonder de rest van de pagina. Maak één tussenkop duidelijker.",
    "image_quality": "Lees alleen de alt-tekst. Voeg het belangrijkste zichtbare detail toe als dat nog ontbreekt.",
    "instructions_quality": "Lees de bereidingsstappen op volgorde en maak één stap concreter met een handeling of hoeveelheid.",
}


def draft_feedback(proposal, decisions):
    if proposal["sourceState"] == "blank":
        return {
            "strength": "",
            "nextStep": "Begin met de basisstructuur en schrijf de naam van je gerecht tussen <h1> en </h1>.",
        }
    criteria = {item["id"]: item for item in proposal["criteria"]}
    found = {key for key, item in criteria.items() if item["status"] == "met"}
    instructions = criteria["instructions_quality"]["evidence"]
    for key in ("ingredients", "steps"):
        if sum(bool(item["text"]) for item in instructions[key]) < 3:
            found.discard(key)
    strength = next((text for key, text in STRENGTHS.items()
                     if key in found and decisions.get(key) == "met"), "")
    next_step = next((text for key, text in NEXT_STEPS.items()
                      if decisions.get(key) in ("missing", "partly_met")), None)
    if next_step is None:
        next_step = ("Lees je bereidingsstappen alsof je klasgenoot het recept voor het eerst maakt. "
                     "Voeg aan één stap een tijd, hoeveelheid of duidelijkere handeling toe." if strength else
                     "Begin met een hoofdkop voor je gerecht. Voeg daarna een korte inleiding in een alinea toe.")
    return {"strength": strength, "nextStep": next_step}


def learner_feedback(proposal, data):
    return {**draft_feedback(proposal, data["decisions"]), **data["feedbackOverrides"]}
