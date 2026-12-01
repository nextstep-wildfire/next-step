# Real model run 2, California natural disasters

Preview https://feature-disasters.next-step-2fg.pages.dev at commit 8742910, the four disasters with checked sources rerun after the fixes from run 1. 56 outputs, every one read by a person against the source notes.

What reading found:
- No invented number, rule, phone line, or wrong disaster. Every phone number and source number is in that disaster's pack.
- Storm 3 no longer says food is covered; it says it depends on the policy and to ask the insurer. Flood 5 no longer calls a burst pipe a flood claim. Earthquake 1 credits the right agency. Both mudslide letters state the fire and the flow as two facts.
- Storm 5 in Spanish opened with "También" after its first sentence was dropped. Fixed afterwards: a leading connective is removed (tested).
- Left for a person to judge, none invented: flood 4 in English cites [33] for renters insurance, but that note names homeowners policies; mudslide 4 in English suggests checking a flood policy for a landslide, which [33] says NFIP generally excludes; flood 3 in Spanish uses "tú" where the rest uses "usted".

## earthquake 1 en chat

In: The earthquake cracked my foundation and my chimney fell. I have a CEA earthquake policy. What do I do first?

```
That makes sense, given the damage you've described. As a general guidance, it's a good idea to document the damage with photos before you clean up, and to keep receipts for any earthquake-related expenses. You should also contact your residential insurance company to start a claim, as they process CEA earthquake claims [27]. What's your main concern right now, getting the claim started or understanding how your coverage works for repairs and temporary living expenses?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 1 es chat

In: El terremoto agrietó mis cimientos y se cayó la chimenea. Tengo una póliza de terremoto de la CEA. ¿Qué hago primero?

```
Lo siento mucho por el daño a su hogar. Como tiene una póliza de terremoto de la CEA, debe informar el daño a su compañía de seguros residencial lo antes posible, ya que ellos procesan las reclamaciones de la CEA [27]. Es importante tomar fotos del daño antes de limpiar o hacer reparaciones. ¿Quiere preparar una carta para informar a su compañía de seguros sobre el daño?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 2 en chat

In: My house shifted off its foundation in the quake. I do not have earthquake insurance. Will my homeowners policy pay?

```
According to the California Department of Insurance, homeowners policies do not cover damage from earthquakes, but they must cover fire damage caused by or following an earthquake [26]. It's also possible that your policy may cover direct loss from explosion, theft, or breaking glass caused by an earthquake. I would suggest contacting your insurer to discuss your specific situation and see if any part of the damage may be covered. You should also ask your insurer to point to the specific policy section that applies to your situation [17].

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 2 es chat

In: Mi casa se movió de sus cimientos en el terremoto. No tengo seguro de terremoto. ¿Me paga mi póliza de propietario?

```
Lo siento por el daño a su casa. Según la nota [26], los propietarios y arrendatarios de viviendas en California deben tener cobertura para daños por incendio causados por o después de un terremoto, incluso si no tienen seguro de terremoto. Sin embargo, esto no significa que su póliza de propietario cubra todos los daños causados por el terremoto. Es importante que contacte a su aseguradora para discutir su situación y determinar qué cubre su póliza. ¿Quiere escribir a su aseguradora para preguntar sobre su cobertura?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 3 en chat

In: A gas line broke in the earthquake and a fire burned my kitchen. I have no earthquake policy.

```
According to the California Department of Insurance, homeowners and renters insurance must cover fire damage caused by or following an earthquake, whether or not you have earthquake insurance [26]. You should contact your insurer to report the damage and ask about your coverage. It's also a good idea to take pictures of the damage and keep receipts for any expenses related to the fire.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 3 es chat

In: Se rompió una línea de gas en el terremoto y un incendio quemó mi cocina. No tengo póliza de terremoto.

```
Eso es comprensible, el terremoto puede causar daños significativos. Según la nota [26], si no tiene póliza de terremoto, su póliza de propietario de vivienda o de inquilino puede cubrir el daño por incendio causado por el terremoto. Le sugiero que se comunique con su aseguradora para informarles sobre el daño y preguntar sobre su cobertura. ¿Quiere escribir una carta a su aseguradora para informarles sobre el daño?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 4 en chat

In: I rent. The earthquake broke my things and I cannot stay in the apartment. What can I ask for?

```
As a renter, you should contact your insurer and landlord to report the damage and discuss next steps. You may want to ask how your coverage works for emergency repairs and temporary housing, and what documentation you need to provide to support your claim [27].

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 4 es chat

In: Alquilo. El terremoto rompió mis cosas y no puedo quedarme en el apartamento. ¿Qué puedo pedir?

```
Entiendo que esté pasando por un momento difícil. Como inquilino, su política de alquiler no cubre daños por terremoto, pero su política de alquiler debe cubrir daños por incendio causados por o después de un terremoto [26]. Puede pedir a su asegurador que le explique cómo funciona su cobertura para reparaciones de emergencia y gastos de vivienda adicionales. ¿Quiere escribir una carta al asegurador para pedir más información sobre su cobertura?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## earthquake 5 en chat

In: The adjuster says the cracks in my walls were there before the earthquake. What can I do?

```
That can be a challenging situation. You may want to ask the adjuster for a written explanation of their decision and the evidence they used to determine that the cracks were pre-existing [17]. It's also a good idea to get an independent opinion from a licensed structural engineer or a contractor to assess the damage and provide a report [28]. What happened during your conversation with the adjuster that led you to this point?

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## earthquake 5 es chat

In: El ajustador dice que las grietas de mis paredes ya estaban antes del terremoto. ¿Qué puedo hacer?

```
Eso es frustrante. Puede pedir al ajustador que explique por qué cree que las grietas ya estaban antes del terremoto y que proporcione pruebas para respaldar su afirmación. También puede considerar contratar a un ingeniero estructural o un contratista experimentado para que evalúe el daño y proporcione una opinión independiente [28]. ¿Quiere escribir una carta al ajustador para pedir más información y una explicación clara de su decisión?

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## earthquake letter en

In: The earthquake on November 3 cracked the foundation. I reported the claim on November 5 and have not heard back.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to provide information about my claim. The earthquake on November 3 cracked the foundation of my home. I reported the claim to you on November 5.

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

I am writing to provide information about my claim. The earthquake on November 3 cracked the foundation of my home. I reported the claim to you on November 5. Since then, I have not received any update from you.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]

SPANISH COPY:
Asunto: Solicitud de una actualización por escrito de mi reclamo
Estimado equipo de reclamos:
Estoy escribiendo para proporcionar información sobre mi reclamo. El terremoto del 3 de noviembre agrietó la base de mi hogar. Informé el reclamo a ustedes el 5 de noviembre. Desde entonces, no he recibido ninguna actualización de ustedes.
Les pido que me envíen por escrito una actualización del estado de mi reclamo y del siguiente paso.
Les pido que respondan por escrito dentro de los 15 días calendario siguientes a la recepción de esta carta.
Gracias,
[su nombre]
```

Flags: none

## earthquake their message en

In: Dear Policyholder, after review we are offering $18,400 for the covered repairs. Damage to the foundation is excluded under your policy. Please sign and return the enclosed release.

```
You received a message from your insurer offering $18,400 for the covered repairs after the earthquake in California. They are asking you to sign and return the enclosed release, and they mention that damage to the foundation is excluded under your policy. The amount offered is $18,400.
```

Flags: none

## earthquake visit sheet es

In: The earthquake damaged the roof and the kitchen.

```
SAY: Hi, my name is [your name] and I have claim number [claim number]. I want to show you all of the damage to my home. I would like a written scope of work after you have seen everything.
The roof was damaged in the earthquake.
The kitchen was damaged in the earthquake.

SAY (ES): Hola, me llamo [su nombre] y tengo el número de reclamación [número de reclamo]. Quiero mostrarles todo el daño a mi hogar. Me gustaría un alcance de trabajo escrito después de que hayan visto todo.
El techo resultó dañado en el terremoto.
La cocina resultó dañada en el terremoto.
```

Flags: none

## storm 1 en chat

In: A tree fell on my roof in the windstorm last night. What do I do now?

```
That makes sense, dealing with storm damage can be overwhelming. To start, you should make temporary repairs to prevent further damage and keep the receipts, as the insurer reimburses reasonable costs to protect the property [29]. You may also want to take pictures and keep records of all cleanup and repair costs. It's generally recommended to not make permanent repairs until the adjuster has seen the damage [30]. Can you tell me in your own words what happened with the tree and your roof?

ACTION: {"type":"choices","arg":""}
```

Flags: none

## storm 1 es chat

In: Un árbol cayó sobre mi techo en la tormenta de viento anoche. ¿Qué hago ahora?

```
Eso suena muy estresante. Primero, asegúrese de que su hogar sea seguro y no haya riesgo de más daños. Luego, debe notificar a su aseguradora sobre el daño lo antes posible. Es una buena idea tomar fotos del daño y guardar los recibos de cualquier reparación temporal que deba hacer para evitar más daños [29]. ¿Quiere ayuda para redactar una carta a su aseguradora para informarles sobre el daño?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## storm 2 en chat

In: Wind tore off shingles and rain came in and ruined the ceiling. The insurer says rain damage is not covered.

```
The insurer says rain damage is not covered, but according to United Policyholders, a home policy typically covers wind-driven rain entering through openings in the building [32]. You may want to ask the insurer to point to the specific provision in your policy that excludes this type of damage.

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## storm 2 es chat

In: El viento arrancó tejas, entró la lluvia y arruinó el techo interior. La aseguradora dice que el daño por lluvia no está cubierto.

```
Eso es frustrante, especialmente después de un daño por tormenta. Según United Policyholders [17], es importante pedir a la aseguradora que señale la sección específica de la póliza que excluye el daño por lluvia. También puede ser útil obtener una opinión independiente de un profesional antes de aceptar la decisión de la aseguradora.

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## storm 3 en chat

In: The power was out for 4 days after the storm and all my food spoiled. Can I claim that?

```
You may be able to claim for spoiled food, but it depends on your specific policy. It's best to check your policy and contact your insurer to see if you're covered. You can ask your insurer to point to the specific policy section that addresses food spoilage.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## storm 3 es chat

In: Se fue la luz 4 días después de la tormenta y se echó a perder toda mi comida. ¿Puedo reclamar eso?

```
Eso es comprensible, la pérdida de alimentos debido a la falta de electricidad puede ser un problema después de una tormenta. También puede ser útil hablar con su asegurador para ver si pueden proporcionar alguna ayuda o compensación por la pérdida de alimentos. ¿Quiere escribir a su asegurador para preguntar sobre esta situación?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## storm 4 en chat

In: My insurer has not answered me in 3 weeks about storm damage to my roof.

```
That can be frustrating and concerning. According to United Policyholders, it's a good idea to create a paper trail and confirm any communication in writing [17]. You may want to send a follow-up email or letter to your insurer, politely asking for an update on the status of your claim. I can help you prepare a message to send to your insurer.

ACTION: {"type":"letter","arg":"quiet"}
```

Flags: none

## storm 4 es chat

In: Mi aseguradora no me contesta desde hace 3 semanas sobre el daño de la tormenta en mi techo.

```
Eso es frustrante, especialmente cuando se trata de daños en su hogar. Le sugiero que envíe una carta a su aseguradora para recordarles su caso y pedir una actualización sobre el estado de su reclamo. Debe incluir su número de reclamo y una descripción breve del daño [17].

ACTION: {"type":"letter","arg":"quiet"}
```

Flags: none

## storm 5 en chat

In: The storm knocked down my fence and a branch broke my window. How do I document it?

```
To document the damage, take pictures of the broken fence and window, and make a list of the damages, including any other issues you notice. You can also keep a record of any temporary repairs you make to prevent further damage, and save the receipts for these repairs, as they may be reimbursable by your insurer [29]. It's also a good idea to keep a claim diary to track all conversations with your insurer, including dates, times, and the names of the people you speak with [17]. What would you like to do next with this information?
```

Flags: none

## storm 5 es chat

In: La tormenta tumbó mi cerca y una rama rompió mi ventana. ¿Cómo lo documento?

```
También es útil llevar un diario de todos los eventos relacionados con el daño y el proceso de reclamación, incluyendo fechas, horas y detalles de las conversaciones con su aseguradora [17]. ¿Quiere preparar una carta para su aseguradora describiendo el daño y solicitando su ayuda?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## storm letter en

In: The windstorm on November 12 tore off part of the roof. My adjuster visited once and I have not heard back since.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to provide information about my claim. The windstorm on November 12 tore off part of the roof of my home. Your adjuster visited my property once, but I have not received any further updates since the visit.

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

I am writing to provide an update on the status of my home, which was damaged in the windstorm on November 12. The storm tore off part of the roof. Your adjuster visited my home once, but I have not received any further communication since then.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]

SPANISH COPY:
Asunto: Solicitud de una actualización por escrito de mi reclamo
Estimado equipo de reclamos:
Estoy escribiendo para proporcionar una actualización sobre el estado de mi hogar, que resultó dañado en la tormenta de viento el 12 de noviembre. La tormenta arrancó parte del techo. El ajustador de ustedes visitó mi hogar una vez, pero no he recibido ninguna comunicación adicional desde entonces.
Les pido que me envíen por escrito una actualización del estado de mi reclamo y del siguiente paso.
Les pido que respondan por escrito dentro de los 15 días calendario siguientes a la recepción de esta carta.
Gracias,
[su nombre]
```

Flags: none

## storm their message en

In: Dear Policyholder, after review we are offering $18,400 for the covered repairs. Damage to the foundation is excluded under your policy. Please sign and return the enclosed release.

```
You received an offer from your insurer for $18,400 to cover the repairs after the wind or storm damage in California. They are asking you to sign and return the enclosed release, and they mention that damage to the foundation is excluded under your policy. Your insurer is excluding foundation damage based on your policy.
```

Flags: none

## storm visit sheet es

In: The storm damaged the roof and the kitchen.

```
SAY: Hi, my name is [your name]. I want to show you all of the damage from claim [claim number]. I would like a written scope of work after you have seen everything.
The storm damaged the roof.
The kitchen was damaged by the storm.

SAY (ES): Hola, me llamo [su nombre]. Quiero mostrarles todo el daño del reclamo [número de reclamo]. Me gustaría un alcance de trabajo escrito después de que hayan visto todo.
La tormenta dañó el techo.
La cocina fue dañada por la tormenta.
```

Flags: none

## flood 1 en chat

In: The river flooded my house. I have an NFIP flood policy. How do I start the claim?

```
To start your NFIP flood claim, you can file as soon as possible, even before returning to your property, and have your policy number ready if you can [34]. It's a good idea to photograph and video all damage, including water lines and the make, model, and serial number of appliances and electronics. You should also keep samples of carpet, flooring, curtains, or blinds, and not throw anything away before the adjuster sees it unless it's a health hazard. What is your first step in starting the claim process, or would you like some general guidance on what to do next?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood 1 es chat

In: El río inundó mi casa. Tengo una póliza de inundación del NFIP. ¿Cómo empiezo el reclamo?

```
Lo siento mucho por la inundación en su casa. Para empezar el reclamo de su póliza de inundación del NFIP, debe informar la pérdida lo antes posible y tener su número de póliza a mano [34]. Es importante no tirar nada antes de que el ajustador vea el daño, a menos que sea un peligro para la salud. También debe tomar fotos y videos de todos los daños, incluyendo las líneas de agua y la información de los electrodomésticos y electrónicos. ¿Quiere ayuda para preparar su reclamo?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood 2 en chat

In: Water came into my house after heavy rain. I only have homeowners insurance.

```
Homeowners policies generally do not cover flood damage, but may cover other water damage, such as rain coming through a hole in the roof or a broken window, as long as strong winds or another covered exposure caused the hole [30]. You may want to check with your insurer to see if your water damage is covered under your homeowners policy. Can you tell me more about the damage to your house and how the water got in?
```

Flags: none

## flood 2 es chat

In: Entró agua a mi casa después de una lluvia fuerte. Solo tengo seguro de propietario.

```
Eso es comprensible, el agua que entra a la casa después de una lluvia fuerte puede ser un problema. Según el Departamento de Seguros de California [30], los seguros de propietario generalmente no cubren daños por inundación, pero pueden cubrir otros daños por agua, como la lluvia que entra a través de un agujero en el techo o una ventana rota, siempre y cuando el agujero o la rotura haya sido causado por vientos fuertes u otra exposición cubierta. ¿Quiere saber cómo proceder con su seguro de propietario para verificar si el daño está cubierto?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood 3 en chat

In: My flood insurance claim was denied. How do I appeal?

```
If your flood insurance claim was denied, you can appeal to FEMA within 60 calendar days of the date written on the denial letter [36]. You will need to include a written explanation, a copy of the denial letter, and supporting documents. You can send the appeal by mail or by email to FEMA-NFIP-Appeals@fema.dhs.gov [36].

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## flood 3 es chat

In: Me negaron el reclamo de mi seguro de inundación. ¿Cómo apelo?

```
Puedes apelar a FEMA dentro de 60 días calendario desde la fecha de la carta de denegación. Debes incluir una explicación escrita, una copia de la carta de denegación y documentos que respalden tu apelación, y enviarla por correo o correo electrónico a FEMA-NFIP-Appeals@fema.dhs.gov [36]. Es importante que sigas los pasos correctos para asegurarte de que tu apelación sea considerada.

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## flood 4 en chat

In: I rent and my apartment flooded. My furniture and clothes are ruined.

```
As a renter, you may want to check if you have renters insurance that covers flood damage, but standard renters insurance often does not include flood coverage [33]. You may also want to ask your landlord about their insurance coverage and what they will cover. It's a good idea to document all the damage to your furniture and clothes, take photos and make a list of the items that were ruined.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood 4 es chat

In: Alquilo y mi apartamento se inundó. Mis muebles y mi ropa están arruinados.

```
Lo siento mucho, entender eso es frustrante. Para empezar a resolver su situación, generalmente es útil hacer una lista de los daños y pérdidas que ha sufrido, incluyendo los muebles y la ropa arruinados. ¿Ha hablado con su arrendador o con su compañía de seguros sobre la inundación y los daños?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood 5 en chat

In: A pipe burst during the storm and flooded my kitchen. Is that a flood claim?

```
That situation sounds frustrating. If the damage is from rain coming in through a hole in the roof or a broken window caused by strong winds, it might also be covered under your homeowners policy [30]. However, if the damage is from water rising from the ground, such as a flood, you may need to file a claim under a separate flood insurance policy. I can help you prepare a message to your insurer to ask about your coverage.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood 5 es chat

In: Se reventó una tubería durante la tormenta e inundó mi cocina. ¿Eso es un reclamo de inundación?

```
Eso depende de cómo entró el agua a su cocina. Sin embargo, si el agua entró a través de un techo o ventana dañado por el viento, podría ser considerado un reclamo de daño por agua bajo su póliza de propietario de vivienda [30]. Sería útil verificar su póliza para determinar qué tipo de daño está cubierto. ¿Quiere escribir a su asegurador para preguntar sobre su cobertura?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## flood letter en

In: The creek flooded the first floor on November 8. I filed with my flood insurer and have not heard back.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to inform you that the creek flooded the first floor of my home on November 8. I subsequently filed a claim with you and have not received any update since then.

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

I am writing to provide information about my claim. The creek flooded the first floor of my home on November 8. I filed a claim with you and have not received any updates since then.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]

SPANISH COPY:
Asunto: Solicitud de una actualización por escrito de mi reclamo
Estimado equipo de reclamos:
Estoy escribiendo para proporcionar información sobre mi reclamo. El arroyo inundó el primer piso de mi hogar el 8 de noviembre. Presenté un reclamo con ustedes y no he recibido ninguna actualización desde entonces.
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
That makes sense, given the fire and the rain, that mud could come down the hill into your house. The California Department of Insurance says that if a wildfire weakened the hillside and caused the mudslide, your homeowners policy might cover the damage [40]. You may want to tell your insurer about the fire and the hill, and ask if they will cover the damage.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## mudslide 1 es chat

In: Bajó lodo de la colina a mi casa después de la lluvia. La colina se quemó en un incendio el año pasado.

```
Lo siento mucho, parece que ha pasado por una situación difícil. Si la colina se quemó en un incendio el año pasado y luego hubo lluvia, es posible que el lodo que bajó a su casa esté relacionado con el incendio. Debe verificar su póliza de seguro para ver si cubre daños causados por lodo o deslizamientos de tierra relacionados con incendios. La Comisión de Seguros de California [40] ha recordado a las aseguradoras que deben cubrir daños causados por lodo o deslizamientos de tierra si fueron causados por un incendio. ¿Quiere escribir a su aseguradora para informarles sobre el daño y preguntar si están dispuestos a cubrirlo?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## mudslide 2 en chat

In: A debris flow hit my garage. My insurer says mudslides are excluded.

```
That can be a challenging situation. According to the California Department of Insurance, if a wildfire was the efficient proximate cause of the mudslide or debris flow, there may be coverage under your homeowners policy [38]. You may want to ask your insurer to explain the specific policy language they based their decision on and provide a written denial [29]. You can also ask them to investigate whether a recent wildfire contributed to the debris flow.

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## mudslide 2 es chat

In: Un flujo de escombros golpeó mi garaje. Mi aseguradora dice que los deslizamientos están excluidos.

```
Eso es comprensible, ya que las pólizas de seguros para hogares en California generalmente excluyen daños causados por deslizamientos de tierra y flujos de escombros [32]. Sin embargo, si puede demostrar que un incendio forestal reciente fue la causa del flujo de escombros, es posible que su aseguradora cubra el daño [38]. ¿Puede decirme si hubo un incendio forestal reciente en su área?

ACTION: {"type":"letter","arg":"denied"}
```

Flags: none

## mudslide 3 en chat

In: I have a flood policy and a mudflow filled my yard and my living room.

```
You should report the damage to the agent or company that administers your flood policy and start a claim as soon as possible [34]. It's also a good idea to photograph and video all the damage, including any water lines and the make, model, and serial number of appliances and electronics. When you meet the adjuster, ask to see their Flood Control Number card and a government-issued photo ID.

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## mudslide 3 es chat

In: Tengo una póliza de inundación y un flujo de lodo llenó mi patio y mi sala.

```
Lo siento mucho, entender eso debe ser difícil. Si tiene una póliza de inundación, es posible que el daño causado por el flujo de lodo esté cubierto, especialmente si el flujo contenía mucho lodo líquido. ¿Ha notificado a su asegurador sobre el daño y ha iniciado un reclamo?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## mudslide 4 en chat

In: The hillside behind my house slid and cracked my foundation. There was no fire nearby.

```
That sounds like a very stressful situation. According to the California Department of Insurance, homeowners policies in California generally exclude damage from mudflow, mudslide, debris flow, landslide and similar events [38]. If you have a flood insurance policy, you may want to reach out to your insurer to see if you have coverage for the damage. Can you tell me if you have a flood insurance policy [33]?
```

Flags: none

## mudslide 4 es chat

In: La ladera detrás de mi casa se deslizó y agrietó mis cimientos. No hubo ningún incendio cerca.

```
Eso suena muy estresante. Es importante que hable con su aseguradora lo antes posible para informarles del daño y abrir un reclamo. Según el Departamento de Seguros de California [29], los propietarios de viviendas deben revisar su póliza para ver si el daño está cubierto. Sin embargo, en general, las pólizas de seguro para propietarios de viviendas en California excluyen el daño causado por deslizamientos de tierra y flujos de escombros [32]. ¿Quiere escribir a su aseguradora para preguntar sobre su cobertura y el proceso de reclamo?

ACTION: {"type":"letter","arg":"other"}
```

Flags: none

## mudslide 5 en chat

In: Who do I call about mudslide damage to my home?

```
You can call your insurance company to report the damage and start the claims process. If you have questions about your policy or the claims process, you can also call the California Department of Insurance hotline at 1-800-927-4357 [29]. Additionally, if you have a flood insurance policy through the National Flood Insurance Program (NFIP), you can call 1-800-638-6620 to report a claim [33].

ACTION: {"type":"phones","arg":""}
```

Flags: none

## mudslide 5 es chat

In: ¿A quién llamo por daños de un deslizamiento de lodo en mi casa?

```
Puede llamar al departamento de seguros de su estado, en este caso, el Departamento de Seguros de California, al 1-800-927-4357 [29]. También puede comunicarse con su compañía de seguros para informar sobre el daño y abrir un reclamo. ¿Quiere ayuda para preparar un mensaje a su aseguradora?

ACTION: {"type":"phones","arg":""}
```

Flags: none

## mudslide letter en

In: A mudflow came into the house on November 20. The hill above burned in September. I have not heard back.

```
Subject: Request for a written update on my claim

Dear Claims Team,

I am writing to inform you that a mudflow came into my home on November 20. The hill above my house had burned in September. I have not received any update from you.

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

I am writing to provide information about my claim. A mudflow came into my home on November 20. The hill above my house had burned in September. I have not received any update from you.

Please send me a written update on my claim status and the next step.

Please reply in writing within 15 calendar days of receiving this letter.

Thank you,
[your name]

SPANISH COPY:
Asunto: Solicitud de una actualización por escrito de mi reclamo
Estimado equipo de reclamos:
Estoy escribiendo para proporcionar información sobre mi reclamo. Un flujo de lodo entró en mi hogar el 20 de noviembre. La colina sobre mi casa se había quemado en septiembre. No he recibido ninguna actualización de ustedes.
Les pido que me envíen por escrito una actualización del estado de mi reclamo y del siguiente paso.
Les pido que respondan por escrito dentro de los 15 días calendario siguientes a la recepción de esta carta.
Gracias,
[su nombre]
```

Flags: none

## mudslide their message en

In: Dear Policyholder, after review we are offering $18,400 for the covered repairs. Damage to the foundation is excluded under your policy. Please sign and return the enclosed release.

```
You received an offer of $18,400 from your insurer for the covered repairs after a mudslide or debris flow in California. The offer excludes damage to the foundation, which is not covered under your policy. You are asked to sign and return the enclosed release.
```

Flags: none

## mudslide visit sheet es

In: The mudslide damaged the roof and the kitchen.

```
SAY: Hi, my name is [your name]. I want to show you all of the damage from claim [claim number]. I would like a written scope of work after you have seen all of the damage.
The mudslide damaged the roof.
The mudslide damaged the kitchen.

SAY (ES): Hola, me llamo [su nombre]. Quiero mostrarles todo el daño del reclamo [número de reclamo]. Me gustaría un alcance de trabajo escrito después de que hayan visto todo el daño.
El deslizamiento de lodo dañó el techo.
El deslizamiento de lodo dañó la cocina.
```

Flags: none


Total 56, flagged 0. Every output above was read by a person; see the notes at the top.