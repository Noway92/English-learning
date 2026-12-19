// TOEIC Listening : Part 2 (question-réponse), Part 3 (conversations), Part 4 (exposés).
// Tout est lu par la synthèse vocale du téléphone ; le texte n'apparaît qu'au bilan.
// Le vocabulaire du pack TOEIC (docs/TOEIC) sert de base, le reste est rédigé pour l'occasion.
import { makeQuestion, makeResponseItem, makeScript } from "./toeicHelpers";

const r = makeResponseItem;
const q = makeQuestion;

export const TOEIC_PART2 = [
  r("t2-01", "When is the expense report due?", ["By close of business on Friday.", "In the accounting department.", "Yes, I wrote it."], "Question en « When » : on attend un moment (by close of business on Friday). Les autres réponses répondent à « where » ou à une question fermée.", "by close of business"),
  r("t2-02", "Who is responsible for the supply chain report?", ["Ms. Park is in charge of it.", "Yes, it's very long.", "Next to the supplier."], "« Who » appelle une personne : Ms. Park. Les autres réponses ne désignent personne.", "be responsible for + noun / -ing"),
  r("t2-03", "Has the shipment arrived yet?", ["Not yet, it has been delayed.", "Yes, I'll arrive tomorrow.", "The shipping company is new."], "Question fermée au Present Perfect : « Not yet » est la réponse naturelle. Les autres reprennent des mots sans répondre.", "shipment"),
  r("t2-04", "Could you submit the report before noon?", ["Sure, I'll send it within the hour.", "At the front desk.", "It was a very long report."], "Une demande poliment formulée appelle un accord (Sure…). « At the front desk » répond à « where ».", "to submit"),
  r("t2-05", "Why was the meeting postponed?", ["The manager is out of town.", "At two o'clock.", "In the main conference room."], "« Why » demande une cause : le responsable est absent. Les autres répondent à « when » et « where ».", "to postpone"),
  r("t2-06", "How long is the lead time for imported parts?", ["About three weeks.", "Yes, they are imported.", "Near the loading dock."], "« How long » demande une durée : about three weeks.", "lead time"),
  r("t2-07", "Do you want to renew the contract or terminate it?", ["Let's renew it for another year.", "Yes, I do.", "At the end of the hall."], "Question à choix (A or B) : on répond en choisissant. « Yes » ne convient jamais à une question avec or.", "to renew"),
  r("t2-08", "Where should I send the invoice?", ["To the accounts department.", "Next Friday.", "It's five hundred dollars."], "« Where » demande un lieu ou un destinataire : the accounts department.", ""),
  r("t2-09", "Isn't the budget subject to approval?", ["Yes, the director has to approve it.", "No, I'm not hungry.", "It's on the first page."], "Question négative : « Yes » confirme que le budget doit être approuvé. Les autres n'ont aucun rapport.", "approval"),
  r("t2-10", "What caused the shortage of materials?", ["A delay at the port.", "Two hundred boxes.", "Yes, on Tuesday."], "« What caused » demande une cause : un retard au port.", "shortage"),
  r("t2-11", "Would you mind clarifying the second point?", ["Not at all, let me explain.", "Two points, I think.", "The meeting room is free."], "Avec « Would you mind… », « Not at all » signifie que ça ne dérange pas. Les autres répondent de travers.", "to clarify"),
  r("t2-12", "Who will oversee the project while Ms. Lee is away?", ["Mr. Chen will take over.", "For about two weeks.", "It's the new project."], "« Who » appelle une personne : Mr. Chen. « For about two weeks » répond à « how long ».", "to take over"),
  r("t2-13", "Don't we need written approval first?", ["Yes, I'll ask the director to sign.", "The pen is on the desk.", "Around five o'clock."], "Question négative : « Yes » confirme le besoin d'approbation et propose la suite. Les autres sont hors sujet.", "approval"),
  r("t2-14", "How many units were shipped?", ["Four hundred and fifty.", "In the warehouse.", "Yes, they were."], "« How many » demande un nombre.", ""),
  r("t2-15", "Is that supplier reliable?", ["We've never had any problem with them.", "About ten kilometers.", "Yes, supply is on Monday."], "Une réponse indirecte est fréquente au TOEIC : never had any problem = fiable. Les autres sont hors sujet.", "supplier"),
  r("t2-16", "When will the new software be rolled out?", ["Early next month.", "In the IT department.", "About ten licenses."], "« When » demande un moment : early next month.", "to roll out"),
  r("t2-17", "Why don't we meet the client in advance?", ["Good idea, let's call her today.", "Her office is far away.", "Yes, she is a client."], "« Why don't we… » est une suggestion : on l'accepte (Good idea). « Yes, she is a client » répète sans répondre.", "in advance"),
  r("t2-18", "Who approved the extra expenditure?", ["The finance director did.", "Yes, it was expensive.", "On the invoice."], "« Who » appelle une personne : the finance director.", "expenditure"),
  r("t2-19", "What's the threshold for needing approval?", ["Anything over two thousand dollars.", "On the third shelf.", "Yes, it's necessary."], "« What » demande ici un montant : anything over two thousand dollars.", "threshold"),
  r("t2-20", "Are you attending the briefing, or is Anna?", ["Anna is going in my place.", "It was brief.", "Yes, a good briefing."], "Question à choix (you or Anna) : on désigne l'un des deux.", ""),
  r("t2-21", "Where can I find the compliance manual?", ["It's on the company website.", "Yes, it complies.", "At the end of March."], "« Where » demande un lieu : on the company website.", "compliance"),
  r("t2-22", "I think we should postpone the launch.", ["I agree, the team needs more time.", "Yes, the lake is near.", "Yesterday at noon."], "Face à une opinion, on exprime son accord ou son désaccord (I agree…).", "to postpone"),
  r("t2-23", "The ongoing negotiations are going well, aren't they?", ["Yes, both sides seem satisfied.", "No, I'll go on Friday.", "A new contract form."], "Question tag : on confirme (Yes, … satisfied). Les autres jouent sur les sons (going / go).", "ongoing"),
  r("t2-24", "How did you find out about the discrepancy?", ["I compared the invoice with the delivery note.", "Yes, it was a big one.", "Around lunchtime."], "« How » demande une manière : en comparant deux documents.", "discrepancy"),
  r("t2-25", "Do you know who is eligible for the bonus?", ["Only full-time employees, I believe.", "At the bonus counter.", "Early in the morning."], "« who » dans la question : la réponse nomme des personnes (full-time employees).", "to be eligible"),
  r("t2-26", "Please remember to confirm the reservation in writing.", ["I'll send an email this afternoon.", "The reservation desk is closed.", "It's a good restaurant."], "Face à un rappel, on promet de le faire (I'll send an email).", "in writing"),
  r("t2-27", "Should we reimburse the customer or send a replacement?", ["A replacement is faster.", "Yes, he is a good customer.", "At the post office."], "Question à choix : on choisit (a replacement).", "to reimburse"),
  r("t2-28", "Who's going to negotiate the contract?", ["Our legal team will handle it.", "Three years, I think.", "Yes, it's negotiable."], "« Who » appelle une personne ou un groupe : our legal team.", "to negotiate"),
  r("t2-29", "How about extending the deadline until Monday?", ["That works for me.", "Just two lines.", "The line is busy."], "« How about… » est une suggestion : on l'accepte (That works for me). Les autres jouent sur « line » / « deadline ».", "to meet a deadline"),
  r("t2-30", "What's the main requirement for the position?", ["Strong skills in logistics.", "At the main entrance.", "Yes, the position is open."], "« What » demande ici une exigence : strong skills in logistics.", "requirement"),
];

export const TOEIC_CONVERSATIONS = [
  makeScript("t3-01", 3, "Conversation · Late shipment", [
    ["M", "Hi Sarah, did the shipment from Norvik arrive this morning?"],
    ["W", "Not yet. The supplier called to say it has been delayed because of a shortage of drivers."],
    ["M", "That's a problem. We need those parts to meet the deadline on Friday."],
    ["W", "I know. I've asked them to send half of it by express delivery."],
    ["M", "Good. Could you also inform the client in writing?"],
    ["W", "Sure, I'll send an email before lunch."],
  ], [
    q("t3-01-1", "What is the problem?", ["A shipment has not arrived.", "An invoice is wrong.", "A client cancelled an order.", "Some parts are damaged."], "Le premier échange : « did the shipment arrive ? » « Not yet. »", "shipment"),
    q("t3-01-2", "Why was the shipment delayed?", ["There are not enough drivers.", "The parts are out of stock.", "The warehouse is closed.", "The client changed the address."], "« because of a shortage of drivers » : manque de chauffeurs.", "shortage"),
    q("t3-01-3", "What will the woman do before lunch?", ["Send an email to the client.", "Call the supplier again.", "Pick up the parts.", "Change the delivery date."], "« I'll send an email before lunch » : elle écrit au client.", "in writing"),
  ]),
  makeScript("t3-02", 3, "Conversation · Expense claim", [
    ["W", "Tom, I submitted my travel expenses two weeks ago, but I haven't been reimbursed yet."],
    ["M", "Did you attach all the receipts? Claims without receipts are not processed."],
    ["W", "I thought I did, but the taxi receipts may be missing."],
    ["M", "Send them to the accounts team and copy me. I'll ask them to process it by Thursday."],
    ["W", "Thanks. I'll do it right away."],
  ], [
    q("t3-02-1", "What is the woman's problem?", ["She has not been reimbursed.", "She lost her passport.", "Her trip was cancelled.", "Her badge does not work."], "« I haven't been reimbursed yet ».", "to reimburse"),
    q("t3-02-2", "What might be missing?", ["Some taxi receipts.", "A signed contract.", "The hotel booking.", "A manager's approval."], "« the taxi receipts may be missing ».", ""),
    q("t3-02-3", "What will the man do?", ["Ask the accounts team to process the claim.", "Pay the woman himself.", "Cancel the claim.", "Book a new trip."], "« I'll ask them to process it by Thursday ».", "to submit"),
  ]),
  makeScript("t3-03", 3, "Conversation · Software roll-out", [
    ["M", "Are we still planning to roll out the new software next month?"],
    ["W", "Yes, but the IT department wants to test it with one team first."],
    ["M", "That makes sense. Which team will be the first?"],
    ["W", "Customer service. If it works well, we'll extend it to all branches in June."],
    ["M", "I'll prepare a short training session for them."],
  ], [
    q("t3-03-1", "What are the speakers discussing?", ["A software launch.", "A new office.", "A hiring plan.", "A budget cut."], "« roll out the new software ».", "to roll out"),
    q("t3-03-2", "Which team will test the software first?", ["Customer service.", "The IT department.", "Accounting.", "Human resources."], "« Customer service. »", ""),
    q("t3-03-3", "What will the man prepare?", ["A training session.", "A budget report.", "A job offer.", "A product list."], "« I'll prepare a short training session ».", ""),
  ]),
  makeScript("t3-04", 3, "Conversation · Contract renewal", [
    ["W", "Mr. Evans, the contract with our cleaning subcontractor expires at the end of the month."],
    ["M", "Should we renew it or look for another company?"],
    ["W", "Their prices are higher than last year, but they have never missed a deadline."],
    ["M", "Then let's try to negotiate a discount before deciding."],
    ["W", "I'll arrange a call with them tomorrow."],
  ], [
    q("t3-04-1", "What is the conversation about?", ["A subcontractor's contract.", "A new employee.", "An office move.", "A late payment."], "« the contract with our cleaning subcontractor expires ».", "subcontractor"),
    q("t3-04-2", "What does the woman say about the company?", ["It is reliable but more expensive than before.", "It is cheap but late.", "It is new on the market.", "It has refused to renew."], "prices higher, but « never missed a deadline ».", "to meet a deadline"),
    q("t3-04-3", "What will the woman do tomorrow?", ["Arrange a call.", "Sign the contract.", "Visit the company.", "Cancel the service."], "« I'll arrange a call with them tomorrow ».", "to negotiate"),
  ]),
  makeScript("t3-05", 3, "Conversation · Postponed meeting", [
    ["M", "Did you see the email? The budget meeting has been postponed."],
    ["W", "Yes, owing to the director's trip. It will probably take place next Wednesday."],
    ["M", "That's after the deadline for the forecast."],
    ["W", "Don't worry. We can send our figures in advance so that everyone can read them before the meeting."],
    ["M", "Good idea. I'll finish my part today."],
  ], [
    q("t3-05-1", "Why was the meeting postponed?", ["The director is traveling.", "The room is not available.", "The budget was approved.", "The figures are wrong."], "« owing to the director's trip ».", "owing to / due to"),
    q("t3-05-2", "What is the man worried about?", ["The meeting is after the forecast deadline.", "The director is angry.", "The budget is too small.", "Nobody read the email."], "« That's after the deadline for the forecast. »", "to postpone"),
    q("t3-05-3", "What will the man do today?", ["Finish his part of the figures.", "Book the room.", "Call the director.", "Write the forecast alone."], "« I'll finish my part today ».", "in advance"),
  ]),
  makeScript("t3-06", 3, "Conversation · Language course", [
    ["W", "Are new employees eligible for the language course?"],
    ["M", "Only after six months in the company. But managers can make an exception if the course is related to the job."],
    ["W", "I started in March, so I'm not eligible yet."],
    ["M", "Talk to your manager. Ask for approval in writing and send it to HR."],
    ["W", "I'll do that this afternoon."],
  ], [
    q("t3-06-1", "What is the woman asking about?", ["Who can take a language course.", "How to change jobs.", "When her contract ends.", "Where to find HR."], "« Are new employees eligible for the language course? »", "to be eligible"),
    q("t3-06-2", "Why is the woman not eligible yet?", ["She has worked there less than six months.", "Her manager refused.", "The course is full.", "She is a part-time employee."], "Six mois d'ancienneté nécessaires ; elle a commencé en mars.", ""),
    q("t3-06-3", "What does the man suggest?", ["Getting written approval from her manager.", "Waiting a year.", "Paying for the course herself.", "Asking a colleague to register."], "« Ask for approval in writing ».", "in writing"),
  ]),
  makeScript("t3-07", 3, "Conversation · Stock count", [
    ["M", "We found a discrepancy in the stock count for aisle four."],
    ["W", "How big is it?"],
    ["M", "About fifty units of the blue folders. The system says we have them, but the shelves are empty."],
    ["W", "Could they have been shipped without being recorded?"],
    ["M", "Possibly. I'll check the delivery notes from last week."],
    ["W", "Let me know as soon as you find something."],
  ], [
    q("t3-07-1", "What was found?", ["A difference between records and actual stock.", "A broken shelf.", "A late delivery.", "A new supplier."], "« a discrepancy in the stock count ».", "discrepancy"),
    q("t3-07-2", "Which product is concerned?", ["Blue folders.", "Printer paper.", "Office chairs.", "Cardboard boxes."], "« fifty units of the blue folders ».", ""),
    q("t3-07-3", "What will the man do next?", ["Check last week's delivery notes.", "Order new folders.", "Close the warehouse.", "Call the supplier."], "« I'll check the delivery notes from last week ».", ""),
  ]),
  makeScript("t3-08", 3, "Conversation · Office chairs", [
    ["W", "I'd like to order new office chairs, but the supplier says the lead time is six weeks."],
    ["M", "That's too long. Our new employees start in three weeks."],
    ["W", "We could rent chairs in the meantime."],
    ["M", "Good idea. Please get a quote and send it to me for approval."],
    ["W", "Of course. My own approval threshold is only five hundred dollars."],
  ], [
    q("t3-08-1", "What is the problem?", ["The delivery time is too long.", "The chairs are too expensive.", "The supplier closed.", "The chairs are broken."], "« the lead time is six weeks. » « That's too long. »", "lead time"),
    q("t3-08-2", "What does the woman suggest?", ["Renting chairs for now.", "Buying cheaper chairs.", "Delaying the new hires.", "Changing supplier."], "« We could rent chairs in the meantime. »", "in the meantime"),
    q("t3-08-3", "Why must the man approve the quote?", ["The cost may exceed the woman's limit.", "He is the supplier.", "He wrote the policy.", "The chairs are for him."], "Le seuil d'approbation de la femme est de 500 dollars : au-delà, il faut l'accord du responsable.", "threshold"),
  ]),
  makeScript("t3-09", 3, "Conversation · Wrong item", [
    ["M", "Customer service, how can I help you?"],
    ["W", "I ordered a printer last week, but the package contained a scanner instead."],
    ["M", "I'm sorry about that. Could you give me your order number?"],
    ["W", "It's 4471."],
    ["M", "I can see the error. We'll send the right printer by express delivery, and you can keep the scanner at no cost."],
    ["W", "That's very generous, thank you."],
  ], [
    q("t3-09-1", "Why is the woman calling?", ["She received the wrong item.", "She wants to cancel an order.", "She has not paid yet.", "She wants a discount."], "« the package contained a scanner instead ».", ""),
    q("t3-09-2", "What does the man ask for?", ["Her order number.", "Her address.", "A photo of the item.", "Her credit card."], "« Could you give me your order number? »", ""),
    q("t3-09-3", "What will the company do?", ["Send the correct printer.", "Refund the scanner.", "Send a technician.", "Call her back next week."], "« We'll send the right printer by express delivery ».", ""),
  ]),
  makeScript("t3-10", 3, "Conversation · Work policy", [
    ["W", "Have you read the new policy? Staff are expected to be available during core hours, wherever they work."],
    ["M", "Yes, from ten to four. I think that's reasonable."],
    ["W", "Me too. However, we must also record our hours in the new system by close of business on Fridays."],
    ["M", "I'll set a reminder so I don't forget."],
  ], [
    q("t3-10-1", "What are the speakers discussing?", ["A new work policy.", "A holiday schedule.", "A salary increase.", "A training course."], "« Have you read the new policy? »", ""),
    q("t3-10-2", "What are staff expected to do?", ["Be available during core hours.", "Work from the office.", "Start at eight o'clock.", "Take Fridays off."], "« expected to be available during core hours ».", "be expected to + base verb"),
    q("t3-10-3", "When must hours be recorded?", ["By the end of the working day on Fridays.", "Every morning.", "At the end of the month.", "Before ten o'clock on Mondays."], "« by close of business on Fridays ».", "by close of business"),
  ]),
];

export const TOEIC_TALKS = [
  makeScript("t4-01", 4, "Announcement · Inventory", [
    ["M", "Attention all staff. The warehouse will be closed for inventory from June 10 to June 14."],
    ["M", "During this period, no shipments will leave the building. Customers have already been informed in writing."],
    ["M", "If you are unable to work extra hours on June 12 or 13, please contact your supervisor before Friday."],
  ], [
    q("t4-01-1", "What is the purpose of the announcement?", ["To announce a warehouse closure.", "To introduce a new supervisor.", "To recruit new staff.", "To change delivery prices."], "Le message annonce la fermeture de l'entrepôt pour inventaire.", ""),
    q("t4-01-2", "What will happen from June 10 to 14?", ["No shipments will leave the building.", "All staff will be on holiday.", "Customers will visit the warehouse.", "Prices will increase."], "« no shipments will leave the building ».", "shipment"),
    q("t4-01-3", "What should staff do if they cannot work extra hours?", ["Contact their supervisor.", "Write to the customers.", "Come on June 14.", "Ask for a replacement."], "« please contact your supervisor before Friday ».", ""),
  ]),
  makeScript("t4-02", 4, "Voicemail · Supplier", [
    ["W", "Hello, this is Karen from Brightline Supplies. I'm calling about your order of two hundred boxes."],
    ["W", "Unfortunately, there will be a delay owing to a shortage of cardboard. We expect to ship everything by next Wednesday."],
    ["W", "If this is a problem, please call me back before noon tomorrow, and we'll try to send part of the order by express delivery."],
  ], [
    q("t4-02-1", "Who is the speaker?", ["A supplier's representative.", "A customer.", "A delivery driver.", "A bank clerk."], "Elle appelle de la part de Brightline Supplies au sujet d'une commande.", "supplier"),
    q("t4-02-2", "Why is the order delayed?", ["There is a shortage of cardboard.", "The warehouse is closed.", "The truck broke down.", "The invoice was not paid."], "« owing to a shortage of cardboard ».", "shortage"),
    q("t4-02-3", "What should the listener do if the delay is a problem?", ["Call back before noon tomorrow.", "Cancel the order online.", "Visit the supplier.", "Wait until Wednesday."], "« please call me back before noon tomorrow ».", ""),
  ]),
  makeScript("t4-03", 4, "Talk · Safety training", [
    ["W", "Welcome to the safety training. Before we begin, I'd like to remind you that all employees must comply with the new regulations."],
    ["W", "Those who complete the course by the end of the month will be eligible for the annual safety bonus."],
    ["W", "The course takes about two hours, and a short test will follow."],
  ], [
    q("t4-03-1", "Who is the audience?", ["Employees attending a training.", "New customers.", "Safety inspectors.", "Job applicants."], "« Welcome to the safety training… all employees ».", "to comply with"),
    q("t4-03-2", "What do employees get if they finish the course by the end of the month?", ["They become eligible for a bonus.", "They receive a certificate.", "They get a day off.", "They can skip the test."], "« will be eligible for the annual safety bonus ».", "to be eligible"),
    q("t4-03-3", "What will happen after the course?", ["A short test.", "A lunch break.", "A factory tour.", "A meeting with the manager."], "« a short test will follow ».", ""),
  ]),
  makeScript("t4-04", 4, "Advertisement · Delivery", [
    ["M", "Looking for reliable delivery? Swift Logistics offers fast shipping to over fifty countries."],
    ["M", "Our lead time is only two days for domestic orders, and you can track every shipment online."],
    ["M", "Order before the end of May and receive a ten percent discount, subject to availability. Visit our website today."],
  ], [
    q("t4-04-1", "What is being advertised?", ["A delivery service.", "A software package.", "An office rental.", "A training course."], "Swift Logistics propose des livraisons rapides.", "shipment"),
    q("t4-04-2", "What is the lead time for domestic orders?", ["Two days.", "Fifty days.", "Two weeks.", "Ten days."], "« only two days for domestic orders ».", "lead time"),
    q("t4-04-3", "What must customers do to get a discount?", ["Order before the end of May.", "Visit a store.", "Sign a long contract.", "Pay in advance."], "« Order before the end of May and receive a ten percent discount ».", "subject to availability"),
  ]),
  makeScript("t4-05", 4, "Talk · Annual meeting", [
    ["W", "Good morning, everyone, and welcome to the annual meeting."],
    ["W", "Owing to renovation work, today's session is being held in the east hall. After the first presentation, there will be a coffee break."],
    ["W", "In the meantime, please make sure your phones are switched off. The meeting will finish at four o'clock."],
  ], [
    q("t4-05-1", "Where is the session being held?", ["In the east hall.", "In the main hall.", "In the cafeteria.", "At another building."], "« today's session is being held in the east hall ».", ""),
    q("t4-05-2", "Why was the location changed?", ["Renovation work is under way.", "The hall is too small.", "The director asked for it.", "There was a power cut."], "« Owing to renovation work ».", "owing to / due to"),
    q("t4-05-3", "What are listeners asked to do?", ["Switch off their phones.", "Register at the desk.", "Take notes.", "Sit near the exit."], "« please make sure your phones are switched off ».", "in the meantime"),
  ]),
  makeScript("t4-06", 4, "Talk · Quarterly results", [
    ["M", "I'm pleased to announce that our sales this quarter exceeded the target by eight percent, whereas last quarter we fell short of it."],
    ["M", "This success is mainly due to the new client program. Thank you all for your commitment."],
    ["M", "Next quarter, our goal is to reduce delivery costs without compromising quality."],
  ], [
    q("t4-06-1", "What is the main topic of the talk?", ["Sales results.", "A new product.", "A hiring plan.", "A company move."], "« our sales this quarter exceeded the target ».", "to exceed a target"),
    q("t4-06-2", "What caused the success?", ["The new client program.", "Lower prices.", "A larger team.", "A new website."], "« mainly due to the new client program ».", ""),
    q("t4-06-3", "What is next quarter's goal?", ["Reduce delivery costs without losing quality.", "Open a new office.", "Hire more staff.", "Raise prices."], "« reduce delivery costs without compromising quality ».", "without + noun / -ing"),
  ]),
  makeScript("t4-07", 4, "Recorded message · Bank", [
    ["W", "Thank you for calling Hartwell Bank. Our offices are closed today because of a public holiday. They will reopen tomorrow at nine."],
    ["W", "If your call is urgent, please press one to speak to a duty officer. To check your account balance, press two."],
    ["W", "Please note that requests to amend your contract must be made in writing."],
  ], [
    q("t4-07-1", "Why are the offices closed?", ["It is a public holiday.", "There is a strike.", "The system is down.", "Staff are in training."], "« closed today because of a public holiday ».", ""),
    q("t4-07-2", "What should callers press for an urgent matter?", ["One.", "Two.", "Nine.", "Zero."], "« press one to speak to a duty officer ».", ""),
    q("t4-07-3", "How must contract changes be requested?", ["In writing.", "By phone.", "At a branch.", "Through a manager."], "« requests to amend your contract must be made in writing ».", "to amend"),
  ]),
  makeScript("t4-08", 4, "Announcement · Parking", [
    ["M", "Attention, all staff. The main parking lot will be closed tomorrow for repairs."],
    ["M", "Prior to the repairs, vehicles must be moved before seven a.m. In the meantime, staff may use the visitor parking area on the north side."],
    ["M", "We apologize for the short notice."],
  ], [
    q("t4-08-1", "What will happen tomorrow?", ["The parking lot will be closed for repairs.", "A new building will open.", "Visitors will arrive.", "Staff will be tested."], "« The main parking lot will be closed tomorrow for repairs. »", ""),
    q("t4-08-2", "What must staff do before seven a.m.?", ["Move their vehicles.", "Sign a form.", "Call security.", "Clean the area."], "« vehicles must be moved before seven a.m. »", "prior to"),
    q("t4-08-3", "Where may staff park?", ["In the visitor area on the north side.", "In the street.", "On the roof.", "At the repair shop."], "« the visitor parking area on the north side ».", "at short notice"),
  ]),
  makeScript("t4-09", 4, "News report · New system", [
    ["W", "Harbor Foods announced today that it will roll out a new delivery system in three cities this autumn."],
    ["W", "The company expects to cut lead time by twenty percent. Analysts forecast that the investment will pay for itself within two years, although they warn that results are subject to market conditions."],
  ], [
    q("t4-09-1", "What did the company announce?", ["A new delivery system.", "A merger.", "A price cut.", "A new factory."], "« roll out a new delivery system ».", "to roll out"),
    q("t4-09-2", "What does the company expect?", ["A shorter lead time.", "A larger workforce.", "Lower salaries.", "More returns."], "« cut lead time by twenty percent ».", "lead time"),
    q("t4-09-3", "What do analysts say about the investment?", ["It should pay for itself within two years.", "It will fail.", "It is too expensive.", "It will double sales."], "« will pay for itself within two years ».", "to forecast"),
  ]),
  makeScript("t4-10", 4, "Talk · Supply chain workshop", [
    ["M", "Thank you for attending today's workshop on supply chain management."],
    ["M", "First, we will look at how to mitigate risks when a supplier fails to deliver on time. Then, I'll show you three ways to streamline the ordering process."],
    ["M", "Please hold your questions until the end, and don't forget to fill in the feedback form before you leave."],
  ], [
    q("t4-10-1", "What is the workshop about?", ["Supply chain management.", "Customer service.", "Computer security.", "Marketing."], "« a workshop on supply chain management ».", "supply chain"),
    q("t4-10-2", "What will the speaker show?", ["Ways to streamline the ordering process.", "A factory tour.", "A new product.", "Next year's budget."], "« three ways to streamline the ordering process ».", "to streamline"),
    q("t4-10-3", "What are listeners asked to do at the end?", ["Fill in a feedback form.", "Buy a ticket.", "Sign the register.", "Test the software."], "« fill in the feedback form before you leave ».", "to mitigate"),
  ]),
];
