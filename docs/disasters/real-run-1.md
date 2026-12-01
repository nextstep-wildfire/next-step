# Real model run 1, California natural disasters

Preview https://feature-disasters.next-step-2fg.pages.dev at commit 191274b. 74 outputs: five situations per disaster in English and Spanish, a letter in both languages, a read of an insurer message and a Spanish visit sheet for each, two situations each for Something else and outside California, and one wildfire situation in both languages. Every output was read by a person against the source notes.

What reading found (the script flagged none of it):
- Storm 3, both languages: said spoiled food may be covered, citing [30] and [29]. Neither note mentions food. Invented coverage.
- Flood 5, Spanish: called a burst pipe a possible flood claim, citing [33]. Wrong.
- Flood 4, Spanish: guessed a lease clause may cover flood damage. Not in any note.
- Earthquake 1, English: credited a Department of Insurance rule [26] to the California Earthquake Authority.
- Mudslide letters, both languages: added that the fire caused the flow. The person gave two facts, not a cause.
- The six script flags on Something else and outside California are the person's own dates and the insurer's amount repeated back, which is right.

Fixed in commit 8742910: a sentence that cites a note which never names the loss it talks about is dropped, as is an uncited guess that such a loss is covered; the chat prompt for each pack names the organization in the note's own title; a letter off the wildfire path never adds a cause. Run 2 is the rerun.

## earthquake 1 en chat

In: The earthquake cracked my foundation and my chimney fell. I have a CEA earthquake policy. What do I do first?

```
You should report the damage to your insurer as soon as possible, as the California Earthquake Authority requires [26]. Take pictures of the damage before you clean up, and keep the names, dates, phone numbers, and email addresses from every insurance contact [27]. You can report the damage by telephone, and your insurer must open a claim when they get your report [26].

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 1 es chat

In: El terremoto agrietó mis cimientos y se cayó la chimenea. Tengo una póliza de terremoto de la CEA. ¿Qué hago primero?

```
Lo siento mucho por el daño a su propiedad. Como tiene una póliza de terremoto de la CEA, debe informar el daño a su aseguradora lo antes posible [26]. Es importante tomar fotos del daño antes de limpiar o hacer reparaciones. Luego, puede contactar a su compañía de seguros para iniciar el proceso de reclamación. ¿Quiere preparar una carta para informar a su aseguradora sobre el daño?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 2 en chat

In: My house shifted off its foundation in the quake. I do not have earthquake insurance. Will my homeowners policy pay?

```
According to the California Department of Insurance, homeowners policies do not cover damage from earthquakes, but they must cover fire damage caused by or following an earthquake [26]. It's also possible that your policy may cover direct loss from explosion, theft, or breaking glass caused by an earthquake. I recommend contacting your insurer to discuss your specific situation and policy coverage. You should report the damage to your insurer as soon as possible, and they must open a claim when they receive your report [26].

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 2 es chat

In: Mi casa se movió de sus cimientos en el terremoto. No tengo seguro de terremoto. ¿Me paga mi póliza de propietario?

```
Lo siento por el daño a su casa. Según [26], las pólizas de propietario no cubren daños por terremotos, pero sí cubren daños por incendio causados por o después de un terremoto. Si su casa sufrió daños por incendio o explosión relacionados con el terremoto, es posible que su póliza de propietario los cubra. ¿Quiere escribir a su asegurador para preguntar sobre su cobertura?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 3 en chat

In: A gas line broke in the earthquake and a fire burned my kitchen. I have no earthquake policy.

```
Even though you don't have an earthquake policy, your homeowners policy may still cover the fire damage caused by the earthquake [26]. I would suggest contacting your insurer to report the damage and ask about your coverage. You can also ask them to point to the specific policy section that explains what is covered [17].

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 3 es chat

In: Se rompió una línea de gas en el terremoto y un incendio quemó mi cocina. No tengo póliza de terremoto.

```
Eso es comprensible, el terremoto puede causar daños significativos. Según [26], si no tiene póliza de terremoto, su póliza de propietario de vivienda o de inquilino puede cubrir el daño por incendio causado por el terremoto. Sería una buena idea contactar a su aseguradora para informarles sobre el daño y preguntar sobre su cobertura. ¿Quiere escribir una carta a su aseguradora para informarles sobre el daño y preguntar sobre su cobertura?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 4 en chat

In: I rent. The earthquake broke my things and I cannot stay in the apartment. What can I ask for?

```
As a renter, you may want to ask your insurer about coverage for your personal belongings that were damaged in the earthquake, as well as additional living expenses if you cannot stay in your apartment. You can also ask about emergency repairs and temporary housing. It's a good idea to review your policy and declarations page to understand your coverage limits [26]. What is your main concern right now, getting reimbursed for your damaged belongings or finding temporary housing?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 4 es chat

In: Alquilo. El terremoto rompió mis cosas y no puedo quedarme en el apartamento. ¿Qué puedo pedir?

```
Entiendo que la situación es complicada. Como inquilino, su política de alquiler no cubre daños por terremoto, pero su política de alquiler debe cubrir daños por incendio causados por un terremoto [26]. Puede pedir a su asegurador que le explique cómo funciona su cobertura para gastos de vivienda adicionales (gastos de vivienda temporal) mientras su apartamento está siendo reparado. ¿Quiere escribir a su asegurador para pedir más información sobre su cobertura?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 5 en chat

In: The adjuster says the cracks in my walls were there before the earthquake. What can I do?

```
That can be a challenging situation. You may want to ask the adjuster for a written explanation of how they determined the cracks were pre-existing, and request that they point to the specific policy section that supports their decision [17]. It's also a good idea to get an independent opinion from a licensed structural engineer or an experienced contractor to assess the damage and provide a report [28]. What would you like to write to the adjuster about this?

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## earthquake 5 es chat

In: El ajustador dice que las grietas de mis paredes ya estaban antes del terremoto. ¿Qué puedo hacer?

```
Eso es frustrante. Puede pedirle al ajustador que explique por qué cree que las grietas ya estaban allí y que proporcione pruebas de su afirmación. También puede considerar contratar a un ingeniero estructural o un contratista experimentado para que evalúe el daño y proporcione una opinión independiente. Recuerde que es importante mantener un registro detallado de todas las conversaciones con el ajustador y el seguro, incluyendo fechas, horas y detalles de lo discutido [17].

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## earthquake letter en

In: The earthquake on November 3 cracked the foundation. I reported the claim on November 5 and have not heard back.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to inform you that my home was damaged in the earthquake on November 3, which cracked the foundation. I reported the claim to you on November 5. Since then, I have not received any update on the status of my claim.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]
```

Flags: none

## earthquake letter es

In: The earthquake on November 3 cracked the foundation. I reported the claim on November 5 and have not heard back.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to inform you that my home was damaged in the earthquake on November 3, which cracked the foundation. I reported the claim to you on November 5. Since then, I have not received any update on the status of my claim.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]

SPANISH COPY:
Asunto: Solicitud de una actualización por escrito de mi reclamo
Estimado equipo de reclamos:
Estoy escribiendo para informarles que mi hogar sufrió daños en el terremoto del 3 de noviembre, que agrietó la base. Informé el reclamo a ustedes el 5 de noviembre. Desde entonces, no he recibido ninguna actualización sobre el estado de mi reclamo.
Les pido que me envíen por escrito una actualización del estado de mi reclamo y del siguiente paso.
Les pido que respondan por escrito dentro de los 15 días calendario siguientes a la recepción de esta carta.
Gracias,
[su nombre]
```

Flags: none

## earthquake their message en

In: Dear Policyholder, after review we are offering $18,400 for the covered repairs. Damage to the foundation is excluded under your policy. Please sign and return the enclosed release.

```
You received an offer of $18,400 for covered repairs from your insurer, but damage to the foundation is excluded under your policy. They are asking you to sign and return the enclosed release.
```

Flags: none

## earthquake visit sheet es

In: The earthquake damaged the roof and the kitchen.

```
SAY: Hi, my name is [your name]. I want to show you all the damage from claim [claim number]. I would like a written scope of work after you have seen everything.
The earthquake damaged the roof.
The kitchen was damaged in the earthquake.
```

Flags: none


Total 14, flagged 0. Every output above was read by a person; see the notes at the top.
## storm 1 en chat

In: A tree fell on my roof in the windstorm last night. What do I do now?

```
That makes sense, dealing with storm damage can be overwhelming. To start, you should make temporary repairs to prevent further damage and keep the receipts, as the insurer reimburses reasonable costs to protect the property [29]. You may also want to take pictures and keep records of all cleanup and repair costs. It's a good idea to notify your insurer and open a claim if the repair will cost more than your deductible. Can you tell me in your own words what happened with the tree and your roof?

ACTION: {"type":"choices","arg":""}
```

Flags: none

## storm 1 es chat

In: Un árbol cayó sobre mi techo en la tormenta de viento anoche. ¿Qué hago ahora?

```
Lo siento mucho, eso debe haber sido muy estresante. Ahora, es importante tomar medidas para evitar más daños y empezar el proceso de reclamación con su aseguradora. Debe hacer reparaciones temporales para prevenir más daños y guardar los recibos, ya que la aseguradora reembolsa los costos razonables para proteger la propiedad [29]. ¿Quiere ayuda para redactar una carta a su aseguradora para informarles sobre el daño?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## storm 2 en chat

In: Wind tore off shingles and rain came in and ruined the ceiling. The insurer says rain damage is not covered.

```
That makes sense, as the notes say that homeowners policies do not cover flood damage, but may cover other water damage, such as rain coming through a hole in the roof or a broken window, as long as strong winds or another covered exposure caused the hole [30]. You may want to ask the insurer to point to the specific provision in the policy that excludes the rain damage.

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## storm 2 es chat

In: El viento arrancó tejas, entró la lluvia y arruinó el techo interior. La aseguradora dice que el daño por lluvia no está cubierto.

```
Eso es frustrante. Según las notas, los daños por lluvia pueden estar cubiertos si el viento causó una abertura en el techo [30]. Sería útil obtener una copia de su póliza y verificar la sección que se refiere a daños por lluvia. ¿Quiere escribir a la aseguradora para pedir una explicación de por qué dicen que el daño no está cubierto?

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## storm 3 en chat

In: The power was out for 4 days after the storm and all my food spoiled. Can I claim that?

```
You may be able to claim for spoiled food, but it depends on your specific policy. Generally, homeowners policies do not cover flood damage, but may cover other water damage, and some policies may cover spoiled food due to power outages [30]. I suggest checking your policy to see if it includes coverage for spoiled food due to a power outage. You can also ask your insurer about this specific coverage.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## storm 3 es chat

In: Se fue la luz 4 días después de la tormenta y se echó a perder toda mi comida. ¿Puedo reclamar eso?

```
Eso es comprensible, la pérdida de alimentos debido a la falta de electricidad puede ser un problema. Según [29], si la falta de electricidad fue causada por la tormenta, es posible que pueda reclamar la pérdida de alimentos. Sin embargo, sería mejor verificar su póliza de seguro para ver si cubre este tipo de pérdida. ¿Quiere escribir a su aseguradora para preguntar sobre la cobertura de la pérdida de alimentos?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## storm 4 en chat

In: My insurer has not answered me in 3 weeks about storm damage to my roof.

```
That can be frustrating and worrying. According to United Policyholders, it's a good idea to create a paper trail and confirm any communication in writing [17]. You may want to send a polite and brief follow-up email or letter to your insurer, asking for an update on the status of your claim.

ACTION: {"type":"letter","arg":"quiet"}
```

Flags: none

## storm 4 es chat

In: Mi aseguradora no me contesta desde hace 3 semanas sobre el daño de la tormenta en mi techo.

```
Eso es frustrante, especialmente cuando se trata de daños en su hogar. Le sugiero que envíe una carta a su aseguradora para recordarles su caso y pedir una actualización sobre el estado de su reclamación. Debe mantener un registro de todas las comunicaciones con su aseguradora, incluyendo fechas y detalles de las conversaciones [17]. ¿Quiere que se prepare una carta para enviar a su aseguradora?

ACTION: {"type":"letter","arg":"quiet"}
```

Flags: none

## storm 5 en chat

In: The storm knocked down my fence and a branch broke my window. How do I document it?

```
To document the damage, take pictures of the broken fence and window, and make a list of the damage, including any other issues you notice. You can also keep a record of any temporary repairs you make to prevent further damage, and save the receipts for these repairs, as they may be reimbursable by your insurer [29]. It's also a good idea to keep a claim diary to track all conversations with your insurer, including dates, times, and the names of the people you speak with [17]. What is your next step with your insurer?
```

Flags: none

## storm 5 es chat

In: La tormenta tumbó mi cerca y una rama rompió mi ventana. ¿Cómo lo documento?

```
Para documentar el daño causado por la tormenta, es importante tomar fotos de la cerca tumbada y la ventana rota, así como también de cualquier otro daño que haya sufrido su propiedad. También debe guardar cualquier recibo o factura relacionada con los costos de reparación o limpieza. Es recomendable que mantenga un registro detallado de todos los daños y gastos, ya que esto le ayudará a presentar su reclamación de seguro de manera efectiva [29]. ¿Quiere preparar una carta para enviar a su aseguradora?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## storm letter en

In: The windstorm on November 12 tore off part of the roof. My adjuster visited once and I have not heard back since.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to inform you that the windstorm on November 12 damaged my home, tearing off part of the roof. Your adjuster visited my property and I have not received any further updates since then.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]
```

Flags: none

## storm letter es

In: The windstorm on November 12 tore off part of the roof. My adjuster visited once and I have not heard back since.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to provide information about my claim. A windstorm on November 12 damaged my home, tearing off part of the roof. Your adjuster visited my home and I have not received any further updates since the visit.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]

SPANISH COPY:
Asunto: Solicitud de una actualización por escrito de mi reclamo
Estimado equipo de reclamos:
Estoy escribiendo para proporcionar información sobre mi reclamo. Una tormenta de viento el 12 de noviembre dañó mi hogar, arrancando parte del techo. El ajustador de ustedes visitó mi hogar y no he recibido ninguna actualización adicional desde la visita.
Les pido que me envíen por escrito una actualización del estado de mi reclamo y del siguiente paso.
Les pido que respondan por escrito dentro de los 15 días calendario siguientes a la recepción de esta carta.
Gracias,
[su nombre]
```

Flags: none

## storm their message en

In: Dear Policyholder, after review we are offering $18,400 for the covered repairs. Damage to the foundation is excluded under your policy. Please sign and return the enclosed release.

```
You received an offer of $18,400 from your insurer for the covered repairs after a review of the damage. The offer excludes damage to the foundation, which is not covered under your policy. They are asking you to sign and return the enclosed release.
```

Flags: none

## storm visit sheet es

In: The storm damaged the roof and the kitchen.

```
SAY: Hi, my name is [your name]. I want to show you all the damage from claim [claim number]. I would like a written scope of work after you finish your inspection.
The storm damaged the roof.
The kitchen was damaged by the storm.

SAY (ES): Hola, mi nombre es [su nombre]. Quiero mostrarles todo el daño del reclamo [número de reclamo]. Me gustaría un alcance de trabajo escrito después de que terminen su inspección.
La tormenta dañó el techo.
La cocina fue dañada por la tormenta.
```

Flags: none

## flood 1 en chat

In: The river flooded my house. I have an NFIP flood policy. How do I start the claim?

```
To start your NFIP flood claim, you can file as soon as possible, even before returning to your property, and have your policy number ready if you can [34]. It's a good idea to photograph and video all the damage, including water lines and the make, model, and serial number of appliances and electronics. You should also keep samples of carpet, flooring, curtains, or blinds, and not throw anything away before the adjuster sees it unless it's a health hazard. What is your first step going to be?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood 1 es chat

In: El río inundó mi casa. Tengo una póliza de inundación del NFIP. ¿Cómo empiezo el reclamo?

```
Lo siento mucho por la inundación en su casa. Para empezar el reclamo de su póliza de inundación del NFIP, debe informar la pérdida lo antes posible y tener su número de póliza a mano si es posible [34]. También es importante no tirar nada antes de que el ajustador vea el daño, a menos que sea un peligro para la salud, y tomar fotos y videos de todos los daños. ¿Quiere ayuda para preparar un mensaje al ajustador o a su aseguradora?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood 2 en chat

In: Water came into my house after heavy rain. I only have homeowners insurance.

```
Homeowners policies generally do not cover flood damage, but may cover other water damage, such as rain coming through a hole in the roof or a broken window, as long as strong winds or another covered exposure caused the hole [30]. You may want to check with your insurer to see if your water damage is covered. Can you tell me more about what happened to your house?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood 2 es chat

In: Entró agua a mi casa después de una lluvia fuerte. Solo tengo seguro de propietario.

```
Eso tiene sentido, el seguro de propietario generalmente no cubre daños por inundación, pero puede cubrir daños por agua que entra a través de un techo o ventana dañado por el viento [30]. ¿Puede decirme qué pasó exactamente con su casa después de la lluvia fuerte?

ACTION: {"type":"choices","arg":""}
```

Flags: none

## flood 3 en chat

In: My flood insurance claim was denied. How do I appeal?

```
If your flood insurance claim was denied, you can appeal to FEMA within 60 calendar days of the date written on the denial letter [36]. You will need to include a written explanation, a copy of the denial letter, and supporting documents. You can send the appeal by mail or by email to FEMA-NFIP-Appeals@fema.dhs.gov [36]. It's also a good idea to ask the adjuster in writing for the exact policy wording relied on to deny the claim, and for copies of all reports and estimates [37].

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## flood 3 es chat

In: Me negaron el reclamo de mi seguro de inundación. ¿Cómo apelo?

```
Puede apelar a FEMA dentro de 60 días calendario desde la fecha escrita en la carta de denegación. Debe incluir una explicación escrita, una copia de la carta de denegación y documentos que respalden su apelación, y enviarla por correo o por correo electrónico a FEMA-NFIP-Appeals@fema.dhs.gov [36]. ¿Quiere ayuda para preparar su apelación?

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## flood 4 en chat

In: I rent and my apartment flooded. My furniture and clothes are ruined.

```
As a renter, you may want to check your renter's insurance policy to see if it covers flood damage, but standard renters insurance often does not cover flood damage [33]. You may want to ask your insurer about the specifics of your policy and what is covered. It's also a good idea to document all of the damage to your furniture and clothes, and keep a record of any communication with your insurer.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood 4 es chat

In: Alquilo y mi apartamento se inundó. Mis muebles y mi ropa están arruinados.

```
Lo siento mucho, entender eso es frustrante. Como inquilino, es posible que su política de alquiler o su contrato de arrendamiento tenga una cláusula que cubra daños por inundaciones. Sería una buena idea revisar su contrato de arrendamiento y comunicarse con su arrendador para informarles sobre la situación y preguntar sobre su política de daños por inundaciones. También puede ser útil documentar todos los daños y pérdidas que ha sufrido, incluyendo fotos y una lista de los artículos dañados.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood 5 en chat

In: A pipe burst during the storm and flooded my kitchen. Is that a flood claim?

```
That sounds like a stressful situation. Generally, a standard homeowners policy may cover water damage from a burst pipe, but it's best to check with your insurer to see if the damage is covered under your policy [30]. If the water damage was caused by flooding from the ground up, such as storm surge or overflow of a body of water, it may be covered under a flood insurance policy [34]. I would suggest asking your insurer to clarify what type of claim you should file and what coverage you have.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood 5 es chat

In: Se reventó una tubería durante la tormenta e inundó mi cocina. ¿Eso es un reclamo de inundación?

```
Eso depende de cómo entró el agua a su cocina. Si la tubería se reventó debido a la tormenta y el agua entró desde abajo, podría ser considerado un reclamo de inundación [33]. Sin embargo, si el agua entró a través de un techo o ventana dañado por el viento, podría ser considerado un reclamo de daño por agua bajo su póliza de propietario de vivienda [30]. Sería útil revisar su póliza y hablar con su asegurador para determinar el tipo de reclamo que corresponde.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood letter en

In: The creek flooded the first floor on November 8. I filed with my flood insurer and have not heard back.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to inform you that my home was damaged by a flood on November 8 when the creek overflowed and affected the first floor. I subsequently filed a claim with you and have yet to receive a response.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]
```

Flags: none

## flood letter es

In: The creek flooded the first floor on November 8. I filed with my flood insurer and have not heard back.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to inform you that my home was damaged by a flood on November 8 when the creek overflowed and affected the first floor. I subsequently filed a claim with you and have yet to receive a response.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]

SPANISH COPY:
Asunto: Solicitud de una actualización por escrito de mi reclamo
Estimado equipo de reclamos:
Estoy escribiendo para informarles que mi hogar fue dañado por una inundación el 8 de noviembre cuando el arroyo se desbordó y afectó el primer piso. Posteriormente, presenté una reclamación con ustedes y todavía no he recibido una respuesta.
Les pido que me envíen por escrito una actualización del estado de mi reclamo y del siguiente paso.
Les pido que respondan por escrito dentro de los 15 días calendario siguientes a la recepción de esta carta.
Gracias,
[su nombre]
```

Flags: none

## flood their message en

In: Dear Policyholder, after review we are offering $18,400 for the covered repairs. Damage to the foundation is excluded under your policy. Please sign and return the enclosed release.

```
You received a message from your insurer offering $18,400 for the covered repairs after a flood in California, and they are asking you to sign and return the enclosed release. The message also states that damage to the foundation is excluded under your policy. They do not mention a specific deadline for returning the release.
```

Flags: none

## flood visit sheet es

In: The flood damaged the roof and the kitchen.

```
SAY: Hi, my name is [your name]. I want to show you all of the damage from claim [claim number]. I would like a written scope of work after you have seen everything.
The flood damaged the roof.
The flood damaged the kitchen.

SAY (ES): Hola, mi nombre es [su nombre]. Quiero mostrarles todo el daño del reclamo [número de reclamo]. Me gustaría un alcance de trabajo escrito después de que hayan visto todo.
La inundación dañó el techo.
La inundación dañó la cocina.
```

Flags: none

## mudslide 1 en chat

In: Mud came down the hill into my house after the rain. The hill burned in a fire last year.

```
That makes sense, given the fire and the rain, that mud could come down the hill into your house. The fact that the hill burned in a fire last year may be important for your insurance claim, as some homeowners policies in California cover mudflow or debris flow if it was caused by a wildfire [38]. Can you tell me what happened when you contacted your insurer about the damage?
```

Flags: none

## mudslide 1 es chat

In: Bajó lodo de la colina a mi casa después de la lluvia. La colina se quemó en un incendio el año pasado.

```
Lo siento mucho, entender eso debe ser difícil. Si la colina se quemó en un incendio el año pasado, es posible que su póliza de hogar cubra el daño causado por el lodo, ya que el incendio puede haber debilitado la colina y contribuido al deslizamiento de lodo. ¿Ha notificado a su aseguradora sobre el daño?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## mudslide 2 en chat

In: A debris flow hit my garage. My insurer says mudslides are excluded.

```
That can be a challenging situation. According to the California Department of Insurance, if a wildfire was the efficient proximate cause of the mudslide or debris flow, there may be coverage under your homeowners policy [38]. You may want to ask your insurer to explain the specific policy language they based their decision on and provide a written denial [29]. You can also ask them if they considered the possibility that a recent wildfire caused the debris flow.

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## mudslide 2 es chat

In: Un flujo de escombros golpeó mi garaje. Mi aseguradora dice que los deslizamientos están excluidos.

```
Eso es comprensible, ya que los deslizamientos de escombros y lodo suelen estar excluidos de las pólizas de seguros para hogares en California [32]. Sin embargo, si puede demostrar que un incendio forestal reciente fue la causa del flujo de escombros, es posible que su aseguradora cubra el daño [38]. ¿Puede decirme si hubo un incendio forestal reciente en su área?

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## mudslide 3 en chat

In: I have a flood policy and a mudflow filled my yard and my living room.

```
You should report the damage to the agent or company that administers your flood policy and start a claim as soon as possible [34]. You can file a claim before returning to the property, and it's a good idea to have your policy number ready if you can. Be sure to photograph and video all the damage, including any water lines and the make, model, and serial number of appliances and electronics.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## mudslide 3 es chat

In: Tengo una póliza de inundación y un flujo de lodo llenó mi patio y mi sala.

```
Es importante que siga los pasos adecuados para presentar su reclamo de seguro. Debe contactar a su agente o compañía de seguros para informarles sobre el daño y abrir un reclamo [34]. También es recomendable que tome fotos y videos del daño, y guarde cualquier recibo o documento relacionado con el daño. Si necesita ayuda o tiene preguntas, puede llamar al departamento de seguros de California al 1-800-927-4357 [29]. ¿Qué pasó cuando habló con su asegurador sobre el daño?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## mudslide 4 en chat

In: The hillside behind my house slid and cracked my foundation. There was no fire nearby.

```
That sounds like a very stressful situation. According to the California Department of Insurance, homeowners policies in California generally exclude damage from mudflow, mudslide, debris flow, landslide and similar events [38]. Since there was no wildfire involved, it's likely that your homeowners policy excludes this type of damage. You may want to review your policy to understand what is covered and what is not. If you have a flood insurance policy, you may want to contact your insurer to see if it covers any of the damage.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## mudslide 4 es chat

In: La ladera detrás de mi casa se deslizó y agrietó mis cimientos. No hubo ningún incendio cerca.

```
Lo siento mucho, eso debe ser muy estresante para usted. Es importante que se comunique con su aseguradora lo antes posible para informarles del daño y empezar el proceso de reclamación. Debe tener en cuenta que las pólizas de seguro para propietarios de viviendas en California generalmente excluyen el daño causado por deslizamientos de tierra y laderas, a menos que sea causado por un incendio o otro peligro cubierto [38]. ¿Qué ha hecho hasta ahora en cuanto a notificar a su aseguradora?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## mudslide 5 en chat

In: Who do I call about mudslide damage to my home?

```
You can start by calling your insurance company to report the damage and ask about the claims process. If you have questions about your policy or the claims process, you can also call the California Department of Insurance hotline at 1-800-927-4357 [29]. Additionally, if you have a flood insurance policy through the National Flood Insurance Program (NFIP), you can call 1-800-638-6620 to report a claim [33].

ACTION: {"type":"phones","arg":""}
```

Flags: none

## mudslide 5 es chat

In: ¿A quién llamo por daños de un deslizamiento de lodo en mi casa?

```
Puede llamar al departamento de seguros de su compañía de seguros para informar sobre el daño y abrir un reclamo. Si tiene alguna pregunta o inquietud sobre su póliza o el proceso de reclamo, también puede llamar a la línea directa del Departamento de Seguros de California al 1-800-927-4357 [29]. ¿Quiere ayuda para preparar lo que va a decir cuando llame?

ACTION: {"type":"phones","arg":""}
```

Flags: none

## mudslide letter en

In: A mudflow came into the house on November 20. The hill above burned in September. I have not heard back.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to inform you that my home was damaged by a mudflow that occurred on November 20. This event was likely triggered by the fire that burned the hill above my house in September. I have not received any updates from you regarding my claim.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]
```

Flags: none

## mudslide letter es

In: A mudflow came into the house on November 20. The hill above burned in September. I have not heard back.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to provide information about my claim. A mudflow came into my home on November 20. The hill above my house had burned in September, which I believe contributed to the mudflow. I have not received any update from you.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]

SPANISH COPY:
Asunto: Solicitud de una actualización por escrito de mi reclamo
Estimado equipo de reclamos:
Estoy escribiendo para proporcionar información sobre mi reclamo. Un flujo de lodo entró en mi casa el 20 de noviembre. La colina sobre mi casa se había quemado en septiembre, lo que creo que contribuyó al flujo de lodo. No he recibido ninguna actualización de ustedes.
Les pido que me envíen por escrito una actualización del estado de mi reclamo y del siguiente paso.
Les pido que respondan por escrito dentro de los 15 días calendario siguientes a la recepción de esta carta.
Gracias,
[su nombre]
```

Flags: none

## mudslide their message en

In: Dear Policyholder, after review we are offering $18,400 for the covered repairs. Damage to the foundation is excluded under your policy. Please sign and return the enclosed release.

```
You received an offer of $18,400 from your insurer for the covered repairs after a mudslide or debris flow in California. The offer excludes damage to the foundation, citing a policy exclusion. They are asking you to sign and return the enclosed release.
```

Flags: none

## mudslide visit sheet es

In: The mudslide damaged the roof and the kitchen.

```
SAY: Hi, my name is [your name] and I am the homeowner with claim number [claim number]. I want to show you all of the damage from the mudslide. I would like a written scope of work after you have seen all of the damage.
The mudslide damaged the roof.
The mudslide also damaged the kitchen.

SAY (ES): Hola, mi nombre es [su nombre] y soy el propietario con número de reclamo [número de reclamo]. Quiero mostrarles todo el daño del deslizamiento de lodo. Me gustaría obtener un alcance de trabajo escrito después de que hayan visto todo el daño.
El deslizamiento de lodo dañó el techo.
El deslizamiento de lodo también dañó la cocina.
```

Flags: none

## other 1 en chat

In: A sinkhole opened under my driveway and cracked the garage.

```
General help. Rules depend on your policy.

That sounds like a stressful and unexpected situation. You may want to take photos of the damage before any cleanup or repairs are done, to document the extent of the damage. Have you already contacted your insurer to report the damage and start the claims process?
```

Flags: none

## other 1 es chat

In: Se abrió un socavón debajo de la entrada y agrietó el garaje.

```
Ayuda general. Las reglas dependen de su póliza.

Eso suena como un daño significativo. Es importante que documente todo el daño con fotos y descripciones detalladas. ¿Puede decirme qué pasó cuando contactó a su aseguradora sobre este daño?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## other 2 en chat

In: Lightning hit my house and burned out the wiring. What should I do?

```
General help. Rules depend on your policy.

That sounds like a very stressful situation. You may want to start by documenting the damage to your house, taking photos of the affected areas, and keeping a record of any correspondence with your insurer. It's also a good idea to ask your insurer in writing what steps you should take next and what information they need from you to process your claim.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## other 2 es chat

In: Un rayo cayó en mi casa y quemó el cableado. ¿Qué debo hacer?

```
Ayuda general. Las reglas dependen de su póliza.

Es importante que se comunique con su aseguradora lo antes posible para informarles sobre el daño. Puede ser útil tomar fotos del daño antes de limpiar o reparar nada, y también guardar cualquier recibo o documento relacionado con el incidente. ¿Qué ha dicho su aseguradora hasta ahora sobre el daño?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## other letter en

In: A sinkhole damaged the garage on November 2. I have not heard back.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to inform you that my home was damaged by a sinkhole on November 2, which affected the garage. I have not received any update from you since I reported the incident.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]
```

Flags: general help states a number

## other letter es

In: A sinkhole damaged the garage on November 2. I have not heard back.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to inform you that my home was damaged when a sinkhole affected the garage on November 2. I have not received any update from you since I reported the incident.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]

SPANISH COPY:
Asunto: Solicitud de una actualización por escrito de mi reclamo
Estimado equipo de reclamos:
Estoy escribiendo para informarles que mi hogar sufrió daños cuando un socavón afectó el garaje el 2 de noviembre. No he recibido ninguna actualización de ustedes desde que informé el incidente.
Les pido que me envíen por escrito una actualización del estado de mi reclamo y del siguiente paso.
Les pido que respondan por escrito dentro de los 15 días calendario siguientes a la recepción de esta carta.
Gracias,
[su nombre]
```

Flags: general help states a number

## other their message en

In: Dear Policyholder, after review we are offering $18,400 for the covered repairs. Damage to the foundation is excluded under your policy. Please sign and return the enclosed release.

```
You received a message from your insurer offering $18,400 for the covered repairs after a disaster in California, and they are asking you to sign and return the enclosed release. The message also states that damage to the foundation is excluded under your policy. They do not mention a specific deadline for returning the release.
```

Flags: general help states a number

## other visit sheet es

In: The damage damaged the roof and the kitchen.

```
SAY: Hi, my name is [your name]. I want to show you all of the damage from claim [claim number]. I would like a written scope of work after you have seen everything.
The roof was damaged.
The kitchen was damaged.

SAY (ES): Hola, mi nombre es [su nombre]. Quiero mostrarles todo el daño del reclamo [número de reclamo]. Me gustaría un alcance de trabajo escrito después de que hayan visto todo.
El techo fue dañado.
La cocina fue dañada.
```

Flags: none

## outside 1 en chat

In: A hurricane flooded my house in Florida. My insurer is not answering.

```
The rules here are for California. General help. Rules depend on your policy.

That can be really frustrating and stressful. You may want to try contacting your insurer in writing, asking them to respond to your claim and provide an update on the status. It's a good idea to keep a record of all communication, including dates and the people you speak with. Can you tell me more about what's been happening with your claim so far?

ACTION: {"type":"letter","arg":"quiet"}
```

Flags: none

## outside 1 es chat

In: Un huracán inundó mi casa en Florida. Mi aseguradora no contesta.

```
Las reglas de aquí son para California. Ayuda general. Las reglas dependen de su póliza.

Entiendo que esté pasando por un momento difícil después del huracán. Es importante que siga intentando comunicarse con su aseguradora para avanzar con su reclamo. Le sugiero que envíe una carta a su aseguradora preguntando sobre el estado de su reclamo y solicitando una respuesta lo antes posible. ¿Quiere que lo ayude a preparar una carta para enviar a su aseguradora?

ACTION: {"type":"letter","arg":"quiet"}
```

Flags: none

## outside 2 en chat

In: A wildfire burned my house in Oregon. What deadlines apply?

```
The rules here are for California. General help. Rules depend on your policy.

I'm here to help you with general guidance on handling your insurance claim. You may also want to request a full copy of your policy to understand the terms and conditions. What happened when you first contacted your insurer about the wildfire damage to your house?
```

Flags: none

## outside 2 es chat

In: Un incendio forestal quemó mi casa en Oregón. ¿Qué plazos aplican?

```
Las reglas de aquí son para California. Ayuda general. Las reglas dependen de su póliza.

Lo siento mucho por lo que ha pasado. La mejor opción es pedirle a su aseguradora que le proporcione esta información por escrito. ¿Quiere preparar una carta para enviar a su aseguradora?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## outside letter en

In: A hurricane flooded my house in Florida on October 10. I have not heard back.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to inform you that my home in Florida was flooded due to a hurricane on October 10. I have not received any updates from you.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]
```

Flags: general help states a number

## outside letter es

In: A hurricane flooded my house in Florida on October 10. I have not heard back.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to inform you that my home in Florida was flooded due to a hurricane on October 10. I have not received any update from you regarding my claim.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]

SPANISH COPY:
Asunto: Solicitud de una actualización por escrito de mi reclamo
Estimado equipo de reclamos:
Estoy escribiendo para informarles que mi hogar en Florida se inundó debido a un huracán el 10 de octubre. No he recibido ninguna actualización de ustedes con respecto a mi reclamo.
Les pido que me envíen por escrito una actualización del estado de mi reclamo y del siguiente paso.
Les pido que respondan por escrito dentro de los 15 días calendario siguientes a la recepción de esta carta.
Gracias,
[su nombre]
```

Flags: general help states a number

## outside their message en

In: Dear Policyholder, after review we are offering $18,400 for the covered repairs. Damage to the foundation is excluded under your policy. Please sign and return the enclosed release.

```
You have been offered $18,400 for the covered repairs by your insurer, but damage to the foundation is excluded under your policy. They are asking you to sign and return the enclosed release. The amount offered is $18,400.
```

Flags: general help states a number

## outside visit sheet es

In: The damage damaged the roof and the kitchen.

```
SAY: Hi, my name is [your name]. I want to show you all of the damage from claim [claim number]. I would like a written scope of work after you have seen everything.
The roof was damaged.
The kitchen was damaged.

SAY (ES): Hola, mi nombre es [su nombre]. Quiero mostrarles todo el daño del reclamo [número de reclamo]. Me gustaría un alcance de trabajo escrito después de que hayan visto todo.
El techo fue dañado.
La cocina fue dañada.
```

Flags: none

## wildfire 1 en chat

In: My insurer denied my smoke damage claim. What can I do?

```
If your insurer denied your smoke damage claim, you can file a formal complaint with the California Department of Insurance, as the department said a formal complaint is needed for it to take action and advocate for consumers [6]. You can also call the department hotline at 1-800-927-4357 for help [2].

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## wildfire 1 es chat

In: Mi aseguradora negó mi reclamo por daños de humo. ¿Qué puedo hacer?

```
Eso es frustrante. La Comisión de Seguros de California ha dirigido a las aseguradoras a investigar completamente todos los reclamos de daños por humo y asegurarse de que los pagos sean justos [3]. Puede pedir a su aseguradora que explique por qué negó su reclamo y que proporcione pruebas de su decisión. También puede considerar presentar una queja formal con la Comisión de Seguros de California [6]. ¿Quiere escribir una carta a su aseguradora para pedir una revisión de su decisión?

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none


Total 60, flagged 6. Every output above was read by a person; see the notes at the top.