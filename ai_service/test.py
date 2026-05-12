import docx
doc = docx.Document()
doc.add_paragraph('Test resume content')
doc.save('/app/test.docx')
